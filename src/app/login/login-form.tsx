"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Moon, Sun } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [dark, setDark] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const fragment = new URLSearchParams(window.location.hash.slice(1));
    if (fragment.has("access_token") || fragment.has("error")) {
      window.location.replace(`/auth/callback${window.location.hash}`);
    }
  }, []);
  async function signIn(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const result = await createClient().auth.signInWithPassword({
      email,
      password,
    });
    setBusy(false);
    if (result.error) {
      setError("No se pudo iniciar sesión. Revisa tus datos de acceso.");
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
              Correo electrónico
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="tu.correo@ejemplo.com"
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
            <Link className="plain" href="/auth/forgot-password">Olvidé mi contraseña</Link>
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
