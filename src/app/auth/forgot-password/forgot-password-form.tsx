"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      // Use the configured localhost origin even when the page was opened via 127.0.0.1.
      const redirectTo = new URL("/auth/callback", window.location.href);
      if (redirectTo.hostname === "127.0.0.1") redirectTo.hostname = "localhost";
      const result = await createClient().auth.resetPasswordForEmail(email, {
        redirectTo: redirectTo.toString(),
      });
      if (result.error) {
        setError(result.error.code === "email_address_not_authorized"
          ? "El servicio de correo del proyecto no permite enviar a esta dirección. El administrador debe configurar SMTP propio."
          : result.error.status === 429
            ? "Se alcanzó el límite temporal de correos. Espera antes de solicitar otro enlace."
            : "Supabase no pudo enviar el enlace. Inténtalo más tarde o consulta al administrador.");
        return;
      }
      setSent(true);
    } catch {
      setError("No se pudo conectar con Supabase. Revisa la conexión e inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-panel"><form className="auth-card" onSubmit={submit}>
    <Image src="/branding/apic-logo.png" alt="Constructora APIC" width={220} height={110} />
    <span className="eyebrow">ACCESO APIC</span>
    <h1>Recuperar contraseña</h1>
    <p>Si la cuenta existe, recibirás un enlace para establecer una contraseña nueva.</p>
    {error && <div className="alert failure" role="alert">{error}</div>}
    {sent ? <div className="alert" role="status">Revisa tu correo. Si no llega, solicita ayuda al administrador.</div> : <>
      <label>Correo electrónico<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="tu.correo@ejemplo.com" /></label>
      <button className="btn primary" disabled={busy}>{busy ? "Enviando..." : "Enviar enlace"}</button>
    </>}
    <Link href="/login">Volver al acceso</Link>
  </form></main>;
}
