"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import type { Obra } from "@/components/real-obras";

type Product = Database["public"]["Tables"]["products"]["Row"];
type Location = Database["public"]["Tables"]["locations"]["Row"];
type Movement = Database["public"]["Tables"]["stock_movements"]["Row"];
type Loan = Database["public"]["Tables"]["loans"]["Row"];
type LoanReturn = Database["public"]["Tables"]["loan_returns"]["Row"];

type ReportRow = {
  date: string;
  type: string;
  product: string;
  location: string;
  quantity: number;
  detail: string;
};

const db = createClient();

const kindLabels: Record<Movement["kind"], string> = {
  entrada: "Entrada",
  salida: "Salida",
  transferencia: "Transferencia",
  compensacion: "Corrección",
};

// Evita que un valor se interprete como fórmula al abrirlo en una hoja de cálculo.
function safeCell(value: string) {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

function csvEscape(value: string | number) {
  // Los números van sin protección: un negativo como -0.25 debe quedar como número, no como texto.
  if (typeof value === "number") return String(value);
  const text = safeCell(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function dayOf(iso: string) {
  return iso.slice(0, 10);
}

export default function RealObraReport({ obras, products, locations }: { obras: Obra[]; products: Product[]; locations: Location[] }) {
  const [obraId, setObraId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [outstanding, setOutstanding] = useState<Map<string, { product: string; pending: number }>>(new Map());
  const [ran, setRan] = useState(false);
  const [generatedAt, setGeneratedAt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const productName = useMemo(() => new Map(products.map((item) => [item.id, item.name])), [products]);
  const locationName = useMemo(() => new Map(locations.map((item) => [item.id, item.name])), [locations]);
  const obraName = obras.find((item) => item.id === obraId)?.name ?? "";

  async function generate() {
    setError(""); setRan(false);
    if (!obraId) return setError("Selecciona una obra.");
    if (from && to && from > to) return setError("La fecha inicial no puede ser posterior a la final.");
    setBusy(true);
    const [moves, loans] = await Promise.all([
      db.from("stock_movements").select("*").eq("obra_id", obraId).order("created_at"),
      db.from("loans").select("*").eq("obra_id", obraId).order("loaned_on"),
    ]);
    const loanIds = (loans.data ?? []).map((loan: Loan) => loan.id);
    const returnsResult = loanIds.length
      ? await db.from("loan_returns").select("*").in("loan_id", loanIds)
      : { data: [] as LoanReturn[], error: null };
    if (moves.error || loans.error || returnsResult.error) {
      setError(moves.error?.message ?? loans.error?.message ?? returnsResult.error?.message ?? "No se pudo generar el reporte.");
      setBusy(false);
      return;
    }

    const inRange = (iso: string) => (!from || dayOf(iso) >= from) && (!to || dayOf(iso) <= to);
    const built: ReportRow[] = [];
    for (const movement of (moves.data ?? []) as Movement[]) {
      if (!inRange(movement.created_at)) continue;
      built.push({
        date: movement.created_at,
        type: kindLabels[movement.kind],
        product: productName.get(movement.product_id) ?? "Producto",
        location: locationName.get(movement.location_id) ?? "Ubicación",
        quantity: Number(movement.quantity),
        detail: [movement.reason, movement.note].filter(Boolean).join(" · "),
      });
    }
    const returnedBy = new Map<string, number>();
    for (const row of (returnsResult.data ?? []) as LoanReturn[]) {
      returnedBy.set(row.loan_id, (returnedBy.get(row.loan_id) ?? 0) + Number(row.quantity));
    }
    const pending = new Map<string, { product: string; pending: number }>();
    for (const loan of (loans.data ?? []) as Loan[]) {
      if (inRange(loan.loaned_on)) {
        built.push({
          date: loan.loaned_on,
          type: "Préstamo",
          product: productName.get(loan.product_id) ?? "Producto",
          location: locationName.get(loan.location_id) ?? "Ubicación",
          quantity: Number(loan.quantity),
          detail: [`Responsable: ${loan.responsible}`, `Destino: ${loan.destination}`, loan.note].filter(Boolean).join(" · "),
        });
      }
      const open = Number(loan.quantity) - (returnedBy.get(loan.id) ?? 0);
      if (open > 0) {
        const entry = pending.get(loan.product_id) ?? { product: productName.get(loan.product_id) ?? "Producto", pending: 0 };
        entry.pending += open;
        pending.set(loan.product_id, entry);
      }
    }
    built.sort((a, b) => a.date.localeCompare(b.date));
    setRows(built);
    setOutstanding(pending);
    setGeneratedAt(new Date().toLocaleString("es-MX"));
    setRan(true);
    setBusy(false);
  }

  function exportCsv() {
    const header = ["Fecha", "Tipo", "Producto", "Ubicación", "Cantidad", "Detalle"];
    const lines = [header, ...rows.map((row) => [
      new Date(row.date).toLocaleString("es-MX"), row.type, row.product, row.location, row.quantity, row.detail,
    ])].map((line) => line.map(csvEscape).join(","));
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `obra-${obraName.replace(/[^\w-]+/g, "_") || "reporte"}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  // El PDF se genera con la impresión del navegador ("Guardar como PDF"): solo se muestra el área del reporte.
  return <section className="card real-form real-obra-report">
    <style>{`
      .obra-print-area { display: none; }
      @media print {
        body * { visibility: hidden; }
        .obra-print-area, .obra-print-area * { visibility: visible; }
        .obra-print-area { display: block; position: absolute; left: 0; top: 0; width: 100%; color: #000; background: #fff; font-size: 11pt; }
        .obra-print-area table { width: 100%; border-collapse: collapse; }
        .obra-print-area th, .obra-print-area td { border: 1px solid #999; padding: 4px; text-align: left; vertical-align: top; }
      }
    `}</style>
    <h2>Reporte por obra</h2>
    {error && <div className="alert failure" role="alert">{error}</div>}
    <form onSubmit={(event) => { event.preventDefault(); void generate(); }}>
      <label>Obra
        <select value={obraId} onChange={(e) => { setObraId(e.target.value); setRan(false); }}>
          <option value="">Selecciona una obra</option>
          {obras.map((obra) => <option key={obra.id} value={obra.id}>{obra.name}{obra.status === "cerrada" ? " (cerrada)" : ""}</option>)}
        </select>
      </label>
      <label>Desde<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
      <label>Hasta<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
      <button className="btn primary" disabled={busy}>{busy ? "Generando..." : "Generar reporte"}</button>
    </form>

    {ran && (rows.length === 0 ? <p>No hay movimientos ni préstamos de esta obra en el periodo.</p> : <>
      <h3>Pendiente de devolución</h3>
      {outstanding.size === 0 ? <p>No hay préstamos pendientes.</p> : <ul className="movement-history">
        {[...outstanding.entries()].map(([productId, entry]) => <li key={productId} className="detail-row"><span>{entry.product}</span><strong>Pendiente {entry.pending}</strong></li>)}
      </ul>}
      <h3>Movimientos y préstamos ({rows.length})</h3>
      <ul className="movement-history">
        {rows.map((row, index) => <li key={`${row.date}-${index}`} className="detail-row">
          <span>{new Date(row.date).toLocaleString("es-MX")} · {row.type}</span>
          <span>{row.product} · {row.location}</span>
          <strong>{row.quantity > 0 ? "+" : ""}{row.quantity}</strong>
          {row.detail && <small>{row.detail}</small>}
        </li>)}
      </ul>
      <div className="real-row">
        <button className="btn" onClick={exportCsv}>Exportar CSV</button>
        <button className="btn" onClick={() => window.print()}>Exportar PDF</button>
      </div>
      <div className="obra-print-area">
        <h1>Reporte de obra: {obraName}</h1>
        <p>Periodo: {from || "desde el inicio"} a {to || "hoy"}. Generado el {generatedAt}.</p>
        <h2>Pendiente de devolución</h2>
        {outstanding.size === 0 ? <p>No hay préstamos pendientes.</p> : <table>
          <thead><tr><th>Producto</th><th>Pendiente</th></tr></thead>
          <tbody>{[...outstanding.entries()].map(([productId, entry]) => <tr key={productId}><td>{entry.product}</td><td>{entry.pending}</td></tr>)}</tbody>
        </table>}
        <h2>Movimientos y préstamos</h2>
        <table>
          <thead><tr><th>Fecha</th><th>Tipo</th><th>Producto</th><th>Ubicación</th><th>Cantidad</th><th>Detalle</th></tr></thead>
          <tbody>{rows.map((row, index) => <tr key={`print-${row.date}-${index}`}><td>{new Date(row.date).toLocaleString("es-MX")}</td><td>{row.type}</td><td>{row.product}</td><td>{row.location}</td><td>{row.quantity}</td><td>{row.detail}</td></tr>)}</tbody>
        </table>
      </div>
    </>)}
  </section>;
}
