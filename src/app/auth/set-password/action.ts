"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasActiveMembership } from "@/lib/supabase/active-member";

export async function changeOwnPassword(password: string, confirmation: string) {
  if (password.length < 12 || password !== confirmation)
    return { ok: false, message: "La contraseña debe tener al menos 12 caracteres y coincidir." };
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user || !(await hasActiveMembership(supabase, user.id)))
    return { ok: false, message: "Sesión o membresía inválida." };
  let admin;
  try { admin = createAdminClient(); }
  catch { return { ok: false, message: "El cambio no está disponible. Contacta al administrador." }; }
  const result = await supabase.auth.updateUser({ password });
  if (result.error) return { ok: false, message: "No se pudo cambiar la contraseña." };
  if (user.app_metadata.password_reset_required === true) {
    const updated = await admin.auth.admin.updateUserById(user.id, {
      app_metadata: { ...user.app_metadata, password_reset_required: false },
    });
    if (updated.error) return { ok: false, message: "La contraseña cambió, pero la activación sigue pendiente. Contacta al administrador." };
  }
  return { ok: true, message: "Contraseña actualizada." };
}
