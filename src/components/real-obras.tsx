"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

export type Obra = Database["public"]["Tables"]["obras"]["Row"];

const db = createClient();

const messages: Record<string, string> = {
  "obra name required": "Indica el nombre de la obra.",
  "obra already exists": "Ya existe una obra con ese nombre.",
  "obra clave already exists": "Ya existe una obra con esa clave.",
  "not authorized": "Tu cuenta no tiene permiso para administrar obras.",
  "password change required": "Debes cambiar tu contraseña antes de administrar obras.",
  "invalid obra status": "Estado de obra no válido.",
  "obra not found": "No se encontró la obra.",
};

function friendly(message: string) {
  return messages[message] ?? message;
}

export default function RealObras({ obras, onChanged }: { obras: Obra[]; onChanged: () => Promise<void> }) {
  const [name, setName] = useState("");
  const [clave, setClave] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function create(event: React.FormEvent) {
    event.preventDefault(); setError(""); setNotice("");
    if (!name.trim()) return setError("Indica el nombre de la obra.");
    setBusy(true);
    const result = await db.rpc("create_obra", { p_name: name.trim(), p_clave: clave.trim() || undefined });
    if (result.error) setError(friendly(result.error.message));
    else { setNotice("Obra registrada."); setName(""); setClave(""); await onChanged(); }
    setBusy(false);
  }

  async function changeStatus(obra: Obra, status: "activa" | "cerrada") {
    setBusy(true); setError(""); setNotice("");
    const result = await db.rpc("set_obra_status", { p_obra: obra.id, p_status: status });
    if (result.error) setError(friendly(result.error.message));
    else { setNotice(status === "cerrada" ? "Obra cerrada. Ya no admite movimientos nuevos." : "Obra reactivada."); await onChanged(); }
    setBusy(false);
  }

  return <section className="card real-form real-obras">
    <h2>Obras</h2>
    {notice && <div className="alert" role="status">{notice}</div>}{error && <div className="alert failure" role="alert">{error}</div>}
    <form onSubmit={create}>
      <label>Nombre de la obra<input value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label>Clave<input value={clave} onChange={(e) => setClave(e.target.value)} placeholder="Opcional" /></label>
      <button className="btn primary" disabled={busy}>{busy ? "Guardando..." : "Registrar obra"}</button>
    </form>
    {obras.length === 0 ? <p>Aún no hay obras registradas.</p> : <ul className="movement-history obra-list">
      <li className="obra-row obra-head" aria-hidden="true"><span>Obra</span><span>Clave</span><span>Estado</span><span>Acción</span></li>
      {obras.map((obra) => <li key={obra.id} className="detail-row obra-row">
        <strong>{obra.name}</strong>
        <span>{obra.clave ?? "—"}</span>
        <span>{obra.status === "activa" ? "Activa" : "Cerrada"}</span>
        {obra.status === "activa"
          ? <button className="plain" disabled={busy} onClick={() => void changeStatus(obra, "cerrada")}>Cerrar obra</button>
          : <button className="plain" disabled={busy} onClick={() => void changeStatus(obra, "activa")}>Reactivar obra</button>}
      </li>)}
    </ul>}
  </section>;
}
