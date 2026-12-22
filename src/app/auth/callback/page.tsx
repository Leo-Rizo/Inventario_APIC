"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { hasActiveMembership } from "@/lib/supabase/active-member";

export default function AuthCallback() {
  const router = useRouter();
  const [message, setMessage] = useState("Verificando enlace...");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    async function complete() {
      const query = new URLSearchParams(window.location.search);
      const hash = new URLSearchParams(window.location.hash.slice(1));
      const code = query.get("code");
      const tokenHash = query.get("token_hash");
      const tokenType = query.get("type");
      const accessToken = hash.get("access_token");
      const refreshToken = hash.get("refresh_token");
      const linkError = query.has("error") || hash.has("error");
      // Remove credentials from browser history before any network request.
      window.history.replaceState(null, "", "/auth/callback");
      if (linkError || (!code && !tokenHash && !(accessToken && refreshToken))) {
        setMessage("El enlace es inválido, expiró o ya fue utilizado.");
        return;
      }
      const supabase = createClient();
      let error;
      if (code) {
        ({ error } = await supabase.auth.exchangeCodeForSession(code));
      } else if (tokenHash && (tokenType === "invite" || tokenType === "recovery")) {
        ({ error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: tokenType }));
      } else if (accessToken && refreshToken) {
        ({ error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken }));
      } else {
        setMessage("El enlace es inválido, expiró o ya fue utilizado.");
        return;
      }
      if (error) {
        setMessage("El enlace es inválido, expiró o ya fue utilizado.");
        return;
      }
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user || !(await hasActiveMembership(supabase, user.id))) {
        await supabase.auth.signOut();
        setMessage("La cuenta no tiene membresía activa en APIC.");
        return;
      }
      router.replace("/auth/set-password");
      router.refresh();
    }
    complete().catch(() => setMessage("No se pudo verificar el enlace. Solicita uno nuevo."));
  }, [router]);

  return (
    <main className="auth-panel">
      <div className="auth-card">
        <span className="eyebrow">ACCESO APIC</span>
        <h1>Confirmar acceso</h1>
        <p role="status">{message}</p>
        <Link href="/auth/forgot-password">Solicitar un enlace nuevo</Link>
      </div>
    </main>
  );
}
