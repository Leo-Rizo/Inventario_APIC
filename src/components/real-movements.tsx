"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

type Product = Database["public"]["Tables"]["products"]["Row"];
type Location = Database["public"]["Tables"]["locations"]["Row"];
type Movement = Database["public"]["Tables"]["stock_movements"]["Row"];
type Obra = Database["public"]["Tables"]["obras"]["Row"];
type Kind = "entrada" | "salida" | "transferencia";

const db = createClient();

const kindLabels: Record<Movement["kind"], string> = {
  entrada: "Entrada",
  salida: "Salida",
  transferencia: "Transferencia",
  compensacion: "Corrección",
};

const messages: Record<string, string> = {
  "Insufficient stock": "No hay existencias suficientes en la ubicación de origen.",
  "reason required": "La salida requiere un motivo.",
  "same location": "La transferencia debe ser entre ubicaciones distintas.",
  "invalid quantity": "La cantidad debe ser positiva y tener hasta tres decimales.",
  "not authorized": "Tu cuenta no tiene permiso para registrar movimientos.",
  "password change required": "Debes cambiar tu contraseña antes de registrar movimientos.",
  "note required": "La corrección requiere una nota.",
  "already reversed": "Este movimiento ya fue corregido.",
  "transfer legs cannot be reversed individually": "Las transferencias no se corrigen por pata; registra una transferencia inversa.",
  "cannot reverse a correction": "Una corrección no se puede corregir.",
  "invalid obra": "La obra seleccionada no está activa.",
};

function friendly(message: string) {
  return messages[message] ?? message;
}

export default function RealMovements({ products, locations, obras, onChanged }: { products: Product[]; locations: Location[]; obras: Obra[]; onChanged: () => Promise<void> }) {
  const [history, setHistory] = useState<Movement[]>([]);
  const [reversed, setReversed] = useState<Set<string>>(new Set());
  const [kind, setKind] = useState<Kind>("entrada");
  const [productId, setProductId] = useState("");
  const [fromId, setFromId] = useState("");
  const [toId, setToId] = useState("");
  const [obraId, setObraId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [correctingId, setCorrectingId] = useState<string | null>(null);
  const [correctionNote, setCorrectionNote] = useState("");

  const productName = useMemo(() => new Map(products.map((item) => [item.id, item.name])), [products]);
  const locationName = useMemo(() => new Map(locations.map((item) => [item.id, item.name])), [locations]);
  const activeProducts = products.filter((item) => !item.archived_at);

  const loadHistory = useCallback(async () => {
    const [movements, reversals] = await Promise.all([
      db.from("stock_movements").select("*").order("created_at", { ascending: false }).limit(200),
      db.from("stock_movements").select("reverses_id").not("reverses_id", "is", null),
    ]);
    if (movements.error) setError(movements.error.message);
    else setHistory(movements.data ?? []);
    if (!reversals.error) setReversed(new Set((reversals.data ?? []).map((row) => row.reverses_id as string)));
  }, []);
  useEffect(() => { const timer = setTimeout(() => { void loadHistory(); }, 0); return () => clearTimeout(timer); }, [loadHistory]);

  function reset() {
    setQuantity(""); setReason(""); setNote(""); setFromId(""); setToId(""); setObraId("");
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError(""); setNotice("");
    const amount = Number(quantity);
    if (!productId) return setError("Selecciona un producto.");
    if (!quantity || !Number.isFinite(amount) || amount <= 0 || Math.round(amount * 1000) !== amount * 1000) return setError("La cantidad debe ser positiva y tener hasta tres decimales.");
    if (kind === "entrada" && !toId) return setError("Selecciona la ubicación de destino.");
    if (kind === "salida" && (!fromId || !reason.trim())) return setError("La salida requiere ubicación de origen y motivo.");
    if (kind === "transferencia" && (!fromId || !toId || fromId === toId)) return setError("La transferencia requiere ubicaciones de origen y destino distintas.");
    setBusy(true);
    const result = kind === "entrada"
      ? await db.rpc("register_stock_movement", { p_product: productId, p_location: toId, p_kind: "entrada", p_quantity: amount, p_reason: null, p_note: note.trim() || null, p_obra: obraId || null })
      : kind === "salida"
        ? await db.rpc("register_stock_movement", { p_product: productId, p_location: fromId, p_kind: "salida", p_quantity: amount, p_reason: reason.trim(), p_note: note.trim() || null, p_obra: obraId || null })
        : await db.rpc("transfer_stock", { p_product: productId, p_from: fromId, p_to: toId, p_quantity: amount, p_note: note.trim() || null });
    if (result.error) setError(friendly(result.error.message));
    else { setNotice("Movimiento registrado."); reset(); await loadHistory(); await onChanged(); }
    setBusy(false);
  }

  function openCorrection(movement: Movement) {
    setError(""); setNotice("");
    setCorrectionNote("");
    setCorrectingId(movement.id);
  }

  function cancelCorrection() {
    setCorrectingId(null);
    setCorrectionNote("");
  }

  async function confirmCorrection(event: React.FormEvent, movement: Movement) {
    event.preventDefault();
    const text = correctionNote.trim();
    if (!text) return setError("La corrección requiere una nota.");
    setBusy(true); setError(""); setNotice("");
    const result = await db.rpc("reverse_stock_movement", { p_movement: movement.id, p_note: text });
    if (result.error) setError(friendly(result.error.message));
    else { setNotice("Corrección registrada."); setCorrectingId(null); setCorrectionNote(""); await loadHistory(); await onChanged(); }
    setBusy(false);
  }

  return <section className="card real-form real-movements">
    <h2>Movimientos</h2>
    {notice && <div className="alert" role="status">{notice}</div>}{error && <div className="alert failure" role="alert">{error}</div>}
    <form onSubmit={submit}>
      <label>Tipo
        <select value={kind} onChange={(e) => { setKind(e.target.value as Kind); setFromId(""); setToId(""); }}>
          <option value="entrada">Entrada</option><option value="salida">Salida</option><option value="transferencia">Transferencia</option>
        </select>
      </label>
      <label>Producto
        <select value={productId} onChange={(e) => setProductId(e.target.value)}>
          <option value="">Selecciona un producto</option>
          {activeProducts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      {(kind === "salida" || kind === "transferencia") && <label>Ubicación de origen
        <select value={fromId} onChange={(e) => setFromId(e.target.value)}>
          <option value="">Selecciona</option>{locations.map((loc) => <option key={loc.id} value={loc.id}>{loc.name}</option>)}
        </select>
      </label>}
      {(kind === "entrada" || kind === "transferencia") && <label>Ubicación de destino
        <select value={toId} onChange={(e) => setToId(e.target.value)}>
          <option value="">Selecciona</option>{locations.map((loc) => <option key={loc.id} value={loc.id}>{loc.name}</option>)}
        </select>
      </label>}
      <label>Cantidad<input type="number" min="0" step="0.001" value={quantity} onChange={(e) => setQuantity(e.target.value)} /></label>
      {kind === "salida" && <label>Motivo obligatorio<input value={reason} onChange={(e) => setReason(e.target.value)} /></label>}
      {kind !== "transferencia" && <label>Obra opcional
        <select value={obraId} onChange={(e) => setObraId(e.target.value)}>
          <option value="">Sin obra</option>{obras.map((obra) => <option key={obra.id} value={obra.id}>{obra.name}</option>)}
        </select>
      </label>}
      <label>Observaciones opcionales<input value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <button className="btn primary" disabled={busy}>{busy ? "Registrando..." : "Registrar movimiento"}</button>
    </form>

    <h3>Historial</h3>
    {history.length === 0 ? <p>Aún no hay movimientos registrados.</p> : <ul className="movement-history">
      {history.map((movement) => {
        const canCorrect = movement.kind === "entrada" || movement.kind === "salida";
        const isReversed = reversed.has(movement.id);
        const amount = Number(movement.quantity);
        return <li key={movement.id} className="detail-row">
          <span>{new Date(movement.created_at).toLocaleString("es-MX")} · {kindLabels[movement.kind]}</span>
          <span>{productName.get(movement.product_id) ?? "Producto"} · {locationName.get(movement.location_id) ?? "Ubicación"}</span>
          <strong>{amount > 0 ? "+" : ""}{amount}</strong>
          {movement.reason && <small>Motivo: {movement.reason}</small>}
          {movement.note && <small>Nota: {movement.note}</small>}
          {isReversed && <em>Corregido</em>}
          {canCorrect && !isReversed && correctingId !== movement.id && <button className="plain" disabled={busy} onClick={() => openCorrection(movement)}>Corregir</button>}
          {correctingId === movement.id && <form className="correction-form" onSubmit={(event) => void confirmCorrection(event, movement)}>
            <label>Nota de la corrección (obligatoria)
              <input value={correctionNote} onChange={(e) => setCorrectionNote(e.target.value)} autoFocus required />
            </label>
            <button className="btn primary" disabled={busy}>{busy ? "Corrigiendo..." : "Confirmar corrección"}</button>
            <button type="button" className="plain" disabled={busy} onClick={cancelCorrection}>Cancelar</button>
          </form>}
        </li>;
      })}
    </ul>}
  </section>;
}
