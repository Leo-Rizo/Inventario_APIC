"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Moon, Sun } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { internalEmail } from "@/lib/auth/username";

export default function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [dark, setDark] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function signIn(event: React.FormEvent) {
    event.preventDefault();
    const email = internalEmail(username);
    if (!email) { setError("Usuario o contraseña incorrectos."); return; }
    setBusy(true);
    setError("");
    const result = await createClient().auth.signInWithPassword({
      email,
      password,
    });
    setBusy(false);
    if (result.error) {
      setError("Usuario o contraseña incorrectos.");
      return;
    }
    if (result.data.user?.app_metadata.apic_managed_account !== true) {
      setError("La cuenta aún no está habilitada para este acceso.");
      return;
    }
    if (result.data.user.app_metadata.password_reset_required !== false) {
      router.replace("/auth/set-password");
      router.refresh();
      return;
    }
    router.replace("/");
    router.refresh();
  }
  return (
    <div className={`app ${dark ? "dark" : "light"}`}>
      <div className="login">
        <div className="login-art">
          <div className="login-logo">
            <Image
              src="/branding/apic-logo.png"
              alt="Constructora APIC"
              width={640}
              height={320}
              priority
            />
          </div>
          <div>
            <span className="eyebrow">PLATAFORMA INTERNA</span>
            <h1>
              Todo tu inventario,
              <br />
              en un solo lugar.
            </h1>
            <p>
              Control visual de materiales, herramientas y movimientos para tu
              equipo.
            </p>
          </div>
          <small>Constructora APIC · Acceso autorizado</small>
        </div>
        <div className="login-right">
          <form className="login-fields" onSubmit={signIn}>
            <span className="eyebrow">BIENVENIDO</span>
            <h2>Accede al inventario</h2>
            <p>Ingresa con tu cuenta autorizada.</p>
            {params.get("denied") === "1" && (
              <div className="alert failure" role="alert">
                Tu cuenta no tiene acceso activo a APIC.
              </div>
            )}
            {error && (
              <div className="alert failure" role="alert">
                {error}
              </div>
            )}
            <label>
              Usuario
              <input
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Tu usuario APIC"
              />
            </label>
            <label>
              Contraseña
              <input
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            <button className="btn primary" disabled={busy}>
              {busy ? "Ingresando..." : "Ingresar"} <ArrowRight size={18} />
            </button>
            <p>¿Olvidaste tu contraseña? Solicita un restablecimiento al administrador APIC.</p>
            {process.env.NODE_ENV === "development" && (
              <Link className="plain" href="/demo">Explorar demostración local</Link>
            )}
            <button
              type="button"
              className="plain"
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun size={16} /> : <Moon size={16} />} Cambiar tema
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
