"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

type Product = Database["public"]["Tables"]["products"]["Row"];
type Location = Database["public"]["Tables"]["locations"]["Row"];
type Loan = Database["public"]["Tables"]["loans"]["Row"];
type LoanReturn = Database["public"]["Tables"]["loan_returns"]["Row"];
type Obra = Database["public"]["Tables"]["obras"]["Row"];

const db = createClient();

const messages: Record<string, string> = {
  "Insufficient available stock": "No hay existencias disponibles suficientes en esa ubicación.",
  "responsible required": "Indica el responsable del préstamo.",
  "destination required": "Indica el destino del préstamo.",
  "invalid quantity": "La cantidad debe ser positiva y tener hasta tres decimales.",
  "not authorized": "Tu cuenta no tiene permiso para registrar préstamos.",
  "password change required": "Debes cambiar tu contraseña antes de registrar préstamos.",
  "loan already returned": "Este préstamo ya fue devuelto por completo.",
  "return exceeds outstanding": "La devolución supera lo pendiente del préstamo.",
  "loan not found": "No se encontró el préstamo.",
  "invalid obra": "La obra seleccionada no está activa.",
};

function friendly(message: string) {
  return messages[message] ?? message;
}

function isValidAmount(amount: number) {
  return Number.isFinite(amount) && amount > 0 && Math.round(amount * 1000) === amount * 1000;
}

export default function RealLoans({ mode, products, locations, obras, onChanged }: { mode: "prestamo" | "devolucion"; products: Product[]; locations: Location[]; obras: Obra[]; onChanged: () => Promise<void> }) {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [returns, setReturns] = useState<LoanReturn[]>([]);
  const [productId, setProductId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [obraId, setObraId] = useState("");
  const [responsible, setResponsible] = useState("");
  const [destination, setDestination] = useState("");
  const [quantity, setQuantity] = useState("");
  const [expectedReturn, setExpectedReturn] = useState("");
  const [note, setNote] = useState("");
  const [returningId, setReturningId] = useState<string | null>(null);
  const [returnQuantity, setReturnQuantity] = useState("");
  const [returnNote, setReturnNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const productName = useMemo(() => new Map(products.map((item) => [item.id, item.name])), [products]);
  const locationName = useMemo(() => new Map(locations.map((item) => [item.id, item.name])), [locations]);
  const activeProducts = products.filter((item) => !item.archived_at);

  const returnedByLoan = useMemo(() => {
    const totals = new Map<string, number>();
    for (const row of returns) totals.set(row.loan_id, (totals.get(row.loan_id) ?? 0) + Number(row.quantity));
    return totals;
  }, [returns]);

  function outstanding(loan: Loan) {
    return Number(loan.quantity) - (returnedByLoan.get(loan.id) ?? 0);
  }

  const loadLoans = useCallback(async () => {
    const [loanRows, returnRows] = await Promise.all([
      db.from("loans").select("*").order("loaned_on", { ascending: false }).limit(200),
      db.from("loan_returns").select("*"),
    ]);
    if (loanRows.error) setError(loanRows.error.message);
    else setLoans(loanRows.data ?? []);
    if (returnRows.error) setError(returnRows.error.message);
    else setReturns(returnRows.data ?? []);
  }, []);
  useEffect(() => { const timer = setTimeout(() => { void loadLoans(); }, 0); return () => clearTimeout(timer); }, [loadLoans]);

  function resetForm() {
    setLocationId(""); setResponsible(""); setDestination(""); setQuantity(""); setExpectedReturn(""); setNote(""); setObraId("");
  }

  async function submitLoan(event: React.FormEvent) {
    event.preventDefault(); setError(""); setNotice("");
    const amount = Number(quantity);
    if (!productId) return setError("Selecciona un producto.");
    if (!locationId) return setError("Selecciona la ubicación de origen.");
    if (!responsible.trim()) return setError("Indica el responsable del préstamo.");
    if (!destination.trim()) return setError("Indica el destino del préstamo.");
    if (!isValidAmount(amount)) return setError("La cantidad debe ser positiva y tener hasta tres decimales.");
    setBusy(true);
    const result = await db.rpc("create_loan", {
      p_product: productId,
      p_location: locationId,
      p_responsible: responsible.trim(),
      p_destination: destination.trim(),
      p_quantity: amount,
      p_expected_return_on: expectedReturn || null,
      p_note: note.trim() || null,
      p_obra: obraId || null,
    });
    if (result.error) setError(friendly(result.error.message));
    else { setNotice("Préstamo registrado."); resetForm(); await loadLoans(); await onChanged(); }
    setBusy(false);
  }

  function openReturn(loan: Loan) {
    setError(""); setNotice("");
    setReturnQuantity(""); setReturnNote("");
    setReturningId(loan.id);
  }

  function cancelReturn() {
    setReturningId(null); setReturnQuantity(""); setReturnNote("");
  }

  async function submitReturn(event: React.FormEvent, loan: Loan) {
    event.preventDefault(); setError(""); setNotice("");
    const amount = Number(returnQuantity);
    if (!isValidAmount(amount)) return setError("La cantidad debe ser positiva y tener hasta tres decimales.");
    if (amount > outstanding(loan)) return setError("La devolución supera lo pendiente del préstamo.");
    setBusy(true);
    const result = await db.rpc("return_loan", { p_loan: loan.id, p_quantity: amount, p_note: returnNote.trim() || null });
    if (result.error) setError(friendly(result.error.message));
    else { setNotice("Devolución registrada."); setReturningId(null); setReturnQuantity(""); setReturnNote(""); await loadLoans(); await onChanged(); }
    setBusy(false);
  }

  // En devoluciones solo se listan los préstamos con pendiente.
  const shown = mode === "devolucion" ? loans.filter((loan) => outstanding(loan) > 0) : loans;

  return <section className="card real-form real-loans">
    <h2>{mode === "prestamo" ? "Registrar préstamo" : "Devoluciones pendientes"}</h2>
    {notice && <div className="alert" role="status">{notice}</div>}{error && <div className="alert failure" role="alert">{error}</div>}
    {mode === "prestamo" && <form onSubmit={submitLoan}>
      <label>Producto
        <select value={productId} onChange={(e) => setProductId(e.target.value)}>
          <option value="">Selecciona un producto</option>
          {activeProducts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <label>Ubicación de origen
        <select value={locationId} onChange={(e) => setLocationId(e.target.value)}>
          <option value="">Selecciona</option>{locations.map((loc) => <option key={loc.id} value={loc.id}>{loc.name}</option>)}
        </select>
      </label>
      <label>Responsable<input value={responsible} onChange={(e) => setResponsible(e.target.value)} /></label>
      <label>Destino<input value={destination} onChange={(e) => setDestination(e.target.value)} /></label>
      <label>Cantidad<input type="number" min="0" step="0.001" value={quantity} onChange={(e) => setQuantity(e.target.value)} /></label>
      <label>Fecha estimada de devolución (opcional)<input type="date" value={expectedReturn} onChange={(e) => setExpectedReturn(e.target.value)} /></label>
      <label>Obra opcional
        <select value={obraId} onChange={(e) => setObraId(e.target.value)}>
          <option value="">Sin obra</option>{obras.map((obra) => <option key={obra.id} value={obra.id}>{obra.name}</option>)}
        </select>
      </label>
      <label>Observaciones opcionales<input value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <button className="btn primary" disabled={busy}>{busy ? "Registrando..." : "Registrar préstamo"}</button>
    </form>}

    <h3>{mode === "prestamo" ? "Préstamos registrados" : "Préstamos con pendiente"}</h3>
    {shown.length === 0 ? <p>{mode === "prestamo" ? "Aún no hay préstamos registrados." : "No hay devoluciones pendientes."}</p> : <ul className="movement-history">
      {shown.map((loan) => {
        const pending = outstanding(loan);
        const closed = pending <= 0;
        return <li key={loan.id} className="detail-row">
          <span>{new Date(loan.loaned_on).toLocaleString("es-MX")} · {loan.responsible} → {loan.destination}</span>
          <span>{productName.get(loan.product_id) ?? "Producto"} · {locationName.get(loan.location_id) ?? "Ubicación"}</span>
          <strong>Pendiente {pending} de {Number(loan.quantity)}</strong>
          {loan.expected_return_on && <small>Devolución estimada: {loan.expected_return_on}</small>}
          {loan.note && <small>Observaciones: {loan.note}</small>}
          {closed && <em>Devuelto</em>}
          {!closed && returningId !== loan.id && <button className="plain" disabled={busy} onClick={() => openReturn(loan)}>Registrar devolución</button>}
          {returningId === loan.id && <form className="return-form" onSubmit={(event) => void submitReturn(event, loan)}>
            <label>Cantidad a devolver (máximo {pending})
              <input type="number" min="0" step="0.001" max={pending} value={returnQuantity} onChange={(e) => setReturnQuantity(e.target.value)} required />
            </label>
            <label>Observaciones opcionales<input value={returnNote} onChange={(e) => setReturnNote(e.target.value)} /></label>
            <button className="btn primary" disabled={busy}>{busy ? "Devolviendo..." : "Confirmar devolución"}</button>
            <button type="button" className="plain" disabled={busy} onClick={cancelReturn}>Cancelar</button>
          </form>}
        </li>;
      })}
    </ul>}
  </section>;
}
