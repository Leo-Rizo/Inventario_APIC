// Run only in a trusted administrator environment. Never commit the output file.
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { resolve, relative, isAbsolute } from "node:path";
import { createClient } from "@supabase/supabase-js";

const names = ["pablo", "daniel", "nicolas", "andy", "miguel", "leonardo"];
const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key,
  APIC_EXISTING_USER_MAP: mappingText, APIC_CREDENTIAL_OUTPUT: output,
  APIC_TARGET_USERS: targetsText, APIC_TARGET_USER: singleTarget } = process.env;
if (!url || !key || !mappingText || !output) throw new Error("Falta configuración administrativa segura.");
const targets = (targetsText ?? singleTarget ?? "").split(",").map(name => name.trim()).filter(Boolean);
if (targets.length === 0 || targets.some(name => !names.includes(name)) || new Set(targets).size !== targets.length)
  throw new Error("Indica APIC_TARGET_USERS con nombres válidos y sin repetir.");
const outputPath = resolve(output);
const rel = relative(process.cwd(), outputPath);
if (!isAbsolute(rel) && !rel.startsWith("..")) throw new Error("La salida de credenciales debe estar fuera del repositorio.");
const existingEmails = JSON.parse(mappingText);
if (names.some(name => !Object.hasOwn(existingEmails, name)))
  throw new Error("El mapa debe declarar los seis usuarios; usa null para quien no tenga cuenta previa.");
const admin = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
const users = [];
for (let page = 1; ; page++) {
  const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
  if (error) throw new Error("No se pudo inspeccionar Auth.");
  users.push(...data.users);
  if (data.users.length < 1000) break;
}
const plan = names.filter(name => targets.includes(name)).map(name => {
  const alias = `${name}@apic.invalid`;
  const legacy = existingEmails[name];
  const matches = users.filter(user => user.email === alias || (legacy && user.email === legacy));
  if (matches.length > 1) throw new Error(`Cuentas ambiguas para ${name}; revisar sin modificar.`);
  return { name, alias, user: matches[0] };
});
if (process.env.APIC_DRY_RUN === "1") {
  const report = [];
  for (const candidate of plan) {
    const { data: member } = candidate.user
      ? await admin.from("apic_members").select("is_active").eq("user_id", candidate.user.id).maybeSingle()
      : { data: null };
    report.push({ username: candidate.name, existing: !!candidate.user,
      userId: candidate.user?.id ?? null, activeMembership: member?.is_active === true });
  }
  console.log(JSON.stringify(report));
  process.exit(0);
}
const credentials = [];
writeFileSync(outputPath, "[]", { mode: 0o600, flag: "wx" });
for (const item of plan) {
  const password = randomBytes(32).toString("base64url");
  const attributes = { email: item.alias, password, email_confirm: true,
    app_metadata: { ...(item.user?.app_metadata ?? {}), apic_managed_account: true, password_reset_required: true } };
  const result = item.user
    ? await admin.auth.admin.updateUserById(item.user.id, attributes)
    : await admin.auth.admin.createUser(attributes);
  if (result.error || !result.data.user) throw new Error(`No se pudo provisionar ${item.name}; revisar estado antes de reintentar.`);
  credentials.push({ username: item.name, temporaryPassword: password });
  writeFileSync(outputPath, JSON.stringify(credentials, null, 2), { mode: 0o600 });
  const { error: memberError } = await admin.from("apic_members").upsert({ user_id: result.data.user.id, is_active: true });
  if (memberError) throw new Error(`Cuenta ${item.name} actualizada, pero falló la membresía (${memberError.code}); revisar antes de reintentar.`);
}
console.log(`Se prepararon ${credentials.length} cuentas. Entrega las credenciales por un canal privado y elimina el archivo después.`);
