"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowDownLeft, ArrowLeftRight, ArrowRight, ArrowUpRight, Bell, Boxes, Grid2X2, Plus, RotateCcw, Truck, type LucideIcon } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import type { Obra } from "@/components/real-obras";
import { localToday, lowStockAlerts, overdueLoanAlerts, type LoanRef, type ProductRef } from "@/lib/inventory/alerts";

type Product = Database["public"]["Tables"]["products"]["Row"];
type Location = Database["public"]["Tables"]["locations"]["Row"];
type Balance = Database["public"]["Views"]["inventory_balances"]["Row"];
type LoanBalance = Database["public"]["Views"]["loan_balances"]["Row"];
type Loan = Database["public"]["Tables"]["loans"]["Row"];
type LoanReturn = Database["public"]["Tables"]["loan_returns"]["Row"];

const db = createClient();

const quick: { id: string; label: string; icon: LucideIcon }[] = [
  { id: "inventario", label: "Nuevo producto", icon: Plus },
  { id: "entrada", label: "Registrar entrada", icon: ArrowDownLeft },
  { id: "salida", label: "Registrar salida", icon: ArrowUpRight },
  { id: "transferencia", label: "Transferencia", icon: ArrowLeftRight },
  { id: "prestamo", label: "Préstamos", icon: Truck },
  { id: "devolucion", label: "Devoluciones", icon: RotateCcw },
];

function Metric({ label, value, icon: Icon, note }: { label: string; value: number | string; icon: LucideIcon; note: string }) {
  return <div className="card metric">
    <div><span>{label}</span><i><Icon size={20} /></i></div>
    <strong>{value}</strong>
    <small>{note}</small>
  </div>;
}

export default function RealDashboard({ products, locations, balances, loanBalances, obras, onNavigate }: {
  products: Product[];
  locations: Location[];
  balances: Balance[];
  loanBalances: LoanBalance[];
  obras: Obra[];
  onNavigate: (id: string) => void;
}) {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [returns, setReturns] = useState<LoanReturn[]>([]);
  const [error, setError] = useState("");

  // Se vuelve a leer cada vez que cambian los saldos (cada recarga del inventario).
  useEffect(() => {
    const timer = setTimeout(async () => {
      const [loanRows, returnRows] = await Promise.all([db.from("loans").select("*"), db.from("loan_returns").select("*")]);
      if (loanRows.error || returnRows.error) setError(loanRows.error?.message ?? returnRows.error?.message ?? "No se pudieron cargar los préstamos.");
      else { setError(""); setLoans(loanRows.data ?? []); setReturns(returnRows.data ?? []); }
    }, 0);
    return () => clearTimeout(timer);
  }, [loanBalances]);

  const totals = useMemo(() => {
    const byProduct = new Map<string, number>();
    for (const row of balances) byProduct.set(row.product_id ?? "", (byProduct.get(row.product_id ?? "") ?? 0) + Number(row.quantity ?? 0));
    return byProduct;
  }, [balances]);

  const pendingByLoan = useMemo(() => {
    const returned = new Map<string, number>();
    for (const row of returns) returned.set(row.loan_id, (returned.get(row.loan_id) ?? 0) + Number(row.quantity));
    return new Map(loans.map((loan) => [loan.id, Number(loan.quantity) - (returned.get(loan.id) ?? 0)]));
  }, [loans, returns]);

  const activeProducts = products.filter((product) => !product.archived_at);
  const units = activeProducts.reduce((sum, product) => sum + (totals.get(product.id) ?? 0), 0);
  const loaned = loanBalances.reduce((sum, row) => sum + Number(row.loaned ?? 0), 0);
  const activeObras = obras.filter((obra) => obra.status === "activa").length;

  const byLocation = useMemo(() => locations.map((location) => ({
    id: location.id,
    name: location.name,
    total: balances.filter((item) => item.location_id === location.id).reduce((sum, item) => sum + Number(item.quantity ?? 0), 0),
  })), [locations, balances]);

  const alerts = useMemo(() => {
    const productRefs: ProductRef[] = products.map((product) => ({ id: product.id, name: product.name, minimum_stock: product.minimum_stock, archived_at: product.archived_at }));
    const loanRefs: LoanRef[] = loans.map((loan) => ({ id: loan.id, product_id: loan.product_id, responsible: loan.responsible, destination: loan.destination, expected_return_on: loan.expected_return_on }));
    return [
      ...lowStockAlerts(productRefs, (id) => totals.get(id) ?? 0),
      ...overdueLoanAlerts(loanRefs, (id) => pendingByLoan.get(id) ?? 0, localToday()),
    ];
  }, [products, loans, totals, pendingByLoan]);

  const pendingLoans = [...pendingByLoan.values()].filter((pending) => pending > 0).length;

  return <>
    {error && <div className="alert failure" role="alert">{error}</div>}
    <div className="metrics">
      <Metric label="Productos activos" value={activeProducts.length} icon={Boxes} note="En el catálogo" />
      <Metric label="Unidades disponibles" value={units} icon={Grid2X2} note="En todas las ubicaciones" />
      <Metric label="Unidades prestadas" value={loaned} icon={Truck} note={`${pendingLoans} préstamos con pendiente`} />
      <Metric label="Alertas" value={alerts.length} icon={Bell} note={`Obras activas: ${activeObras}`} />
    </div>
    <div className="columns">
      <section className="card">
        <div className="card-head"><div><span className="eyebrow">ACCESOS DIRECTOS</span><h2>Acciones rápidas</h2></div></div>
        <div className="quick-grid">
          {quick.map((action) => <button className="quick" key={action.id} onClick={() => onNavigate(action.id)}>
            <span><action.icon size={19} /></span>
            <b>{action.label}</b>
            <ArrowRight size={15} />
          </button>)}
        </div>
      </section>
      <section className="card">
        <div className="card-head"><div><span className="eyebrow">DISTRIBUCIÓN</span><h2>Por ubicación</h2></div></div>
        {byLocation.map((item) => <div className="location" key={item.id}>
          <b>{item.name}</b>
          <span>{item.total} unidades</span>
          <div><i style={{ width: `${Math.max(6, (item.total / Math.max(units, 1)) * 100)}%` }} /></div>
        </div>)}
      </section>
    </div>
    <section className="card">
      <div className="card-head"><div><span className="eyebrow">ALERTAS</span><h2>Alertas ({alerts.length})</h2></div></div>
      {alerts.length === 0 ? <p>No hay alertas activas.</p> : <ul className="movement-history">
        {alerts.map((alert) => <li key={alert.id} className="detail-row">
          <em>{alert.kind === "stock_bajo" ? "Stock bajo" : "Préstamo vencido"}</em>
          <span>{alert.text}</span>
        </li>)}
      </ul>}
    </section>
  </>;
}
