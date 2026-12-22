"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback`,
    });
    setBusy(false);
    // Keep the same response whether the address exists or the provider throttles it.
    setSent(true);
  }

  return <main className="auth-panel"><form className="auth-card" onSubmit={submit}>
    <Image src="/branding/apic-logo.png" alt="Constructora APIC" width={220} height={110} />
    <span className="eyebrow">ACCESO APIC</span>
    <h1>Recuperar contraseña</h1>
    <p>Si la cuenta existe, recibirás un enlace para establecer una contraseña nueva.</p>
    {sent ? <div className="alert" role="status">Revisa tu correo. Si no llega, solicita ayuda al administrador.</div> : <>
      <label>Correo electrónico<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="tu.correo@ejemplo.com" /></label>
      <button className="btn primary" disabled={busy}>{busy ? "Enviando..." : "Enviar enlace"}</button>
    </>}
    <Link href="/login">Volver al acceso</Link>
  </form></main>;
}
