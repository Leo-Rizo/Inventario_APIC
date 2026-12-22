"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function changeOwnPassword(password: string, confirmation: string) {
  if (password.length < 12 || password !== confirmation)
    return { ok: false, message: "La contraseña debe tener al menos 12 caracteres y coincidir." };
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user || user.app_metadata.apic_managed_account !== true)
    return { ok: false, message: "Sesión o membresía inválida." };
  let admin;
  try { admin = createAdminClient(); }
  catch { return { ok: false, message: "El cambio no está disponible. Contacta al administrador." }; }
  const { data: member } = await admin.from("apic_members").select("user_id").eq("user_id", user.id).eq("is_active", true).maybeSingle();
  if (!member) return { ok: false, message: "Sesión o membresía inválida." };
  const result = await supabase.auth.updateUser({ password });
  if (result.error) return { ok: false, message: "No se pudo cambiar la contraseña." };
  if (user.app_metadata.password_reset_required === true) {
    const updated = await admin.auth.admin.updateUserById(user.id, {
      app_metadata: { ...user.app_metadata, password_reset_required: false },
    });
    if (updated.error) return { ok: false, message: "La contraseña cambió, pero la activación sigue pendiente. Contacta al administrador." };
    await supabase.auth.refreshSession();
  }
  return { ok: true, message: "Contraseña actualizada." };
}
