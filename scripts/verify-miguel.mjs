// Read-only check of Miguel's temporary access state. It performs NO writes and
// does not use the service role key. It does not validate the password change or
// write paths: those must run on a disposable test project, never on production.
// Run only in a trusted environment and delete the credential file afterwards.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const credentialPath = process.env.APIC_CREDENTIAL_OUTPUT;
if (!credentialPath) throw new Error("Falta APIC_CREDENTIAL_OUTPUT.");
const credentials = JSON.parse(readFileSync(credentialPath, "utf8"));
const credential = credentials.find(item => item.username === "miguel");
if (!credential) throw new Error("No hay credencial de miguel en el archivo.");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !publishableKey) throw new Error("Falta configuración pública de Supabase.");

const client = createClient(url, publishableKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const signed = await client.auth.signInWithPassword({
  email: "miguel@apic.invalid",
  password: credential.temporaryPassword,
});
if (signed.error || !signed.data.user) throw new Error("No se pudo autenticar a miguel.");

const meta = signed.data.user.app_metadata ?? {};
const result = {
  login: true,
  managedAccount: meta.apic_managed_account === true,
  passwordChangeRequired: meta.password_reset_required === true,
  // While the gate is active, restrictive RLS should return zero rows, not an error.
  gatedReads: {},
};

for (const table of ["apic_members", "categories", "units", "locations", "products", "product_images", "stock_movements"]) {
  const { data, error } = await client.from(table).select("*").limit(1);
  result.gatedReads[table] = error ? `error:${error.code ?? "unknown"}` : `rows:${data?.length ?? 0}`;
}
const balances = await client.from("inventory_balances").select("product_id").limit(1);
result.gatedReads.inventory_balances = balances.error ? `error:${balances.error.code ?? "unknown"}` : `rows:${balances.data?.length ?? 0}`;

await client.auth.signOut();
console.log(JSON.stringify(result, null, 2));
