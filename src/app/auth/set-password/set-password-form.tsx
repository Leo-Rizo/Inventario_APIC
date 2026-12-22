"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { hasActiveMembership } from "@/lib/supabase/active-member";

export default function SetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (password.length < 12) { setError("La contraseña debe tener al menos 12 caracteres."); return; }
    if (password !== confirmation) { setError("Las contraseñas no coinciden."); return; }
    setBusy(true);
    setError("");
    const supabase = createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user || !(await hasActiveMembership(supabase, user.id))) {
      setError("La sesión o la membresía ya no es válida. Solicita un enlace nuevo.");
      setBusy(false);
      return;
    }
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) { setError("No se pudo guardar la contraseña. Solicita un enlace nuevo."); return; }
    router.replace("/");
    router.refresh();
  }

  return <main className="auth-panel"><form className="auth-card" onSubmit={submit}>
    <Image src="/branding/apic-logo.png" alt="Constructora APIC" width={220} height={110} />
    <span className="eyebrow">ACCESO APIC</span>
    <h1>Establece tu contraseña</h1>
    <p>Usa al menos 12 caracteres para proteger tu cuenta.</p>
    {error && <div className="alert failure" role="alert">{error}</div>}
    <label>Nueva contraseña<input type="password" autoComplete="new-password" required minLength={12} value={password} onChange={event => setPassword(event.target.value)} /></label>
    <label>Confirma la contraseña<input type="password" autoComplete="new-password" required value={confirmation} onChange={event => setConfirmation(event.target.value)} /></label>
    <button className="btn primary" disabled={busy}>{busy ? "Guardando..." : "Guardar contraseña"}</button>
  </form></main>;
}
