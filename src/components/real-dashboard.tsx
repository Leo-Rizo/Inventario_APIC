"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import type { Obra } from "@/components/real-obras";
import { localToday, lowStockAlerts, overdueLoanAlerts, type LoanRef, type ProductRef } from "@/lib/inventory/alerts";

type Product = Database["public"]["Tables"]["products"]["Row"];
type Balance = Database["public"]["Views"]["inventory_balances"]["Row"];
type LoanBalance = Database["public"]["Views"]["loan_balances"]["Row"];
type Loan = Database["public"]["Tables"]["loans"]["Row"];
type LoanReturn = Database["public"]["Tables"]["loan_returns"]["Row"];

const db = createClient();

export default function RealDashboard({ products, balances, loanBalances, obras }: { products: Product[]; balances: Balance[]; loanBalances: LoanBalance[]; obras: Obra[] }) {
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
  const openLoans = [...pendingByLoan.values()].filter((pending) => pending > 0).length;
  const activeObras = obras.filter((obra) => obra.status === "activa").length;

  const alerts = useMemo(() => {
    const productRefs: ProductRef[] = products.map((product) => ({ id: product.id, name: product.name, minimum_stock: product.minimum_stock, archived_at: product.archived_at }));
    const loanRefs: LoanRef[] = loans.map((loan) => ({ id: loan.id, product_id: loan.product_id, responsible: loan.responsible, destination: loan.destination, expected_return_on: loan.expected_return_on }));
    return [
      ...lowStockAlerts(productRefs, (id) => totals.get(id) ?? 0),
      ...overdueLoanAlerts(loanRefs, (id) => pendingByLoan.get(id) ?? 0, localToday()),
    ];
  }, [products, loans, totals, pendingByLoan]);

  return <section className="card real-dashboard">
    <h2>Resumen</h2>
    {error && <div className="alert failure" role="alert">{error}</div>}
    <div className="real-row">
      <div className="detail-row"><span>Productos activos</span><strong>{activeProducts.length}</strong></div>
      <div className="detail-row"><span>Unidades en existencia</span><strong>{units}</strong></div>
      <div className="detail-row"><span>Prestado</span><strong>{loaned}</strong></div>
      <div className="detail-row"><span>Préstamos con pendiente</span><strong>{openLoans}</strong></div>
      <div className="detail-row"><span>Obras activas</span><strong>{activeObras}</strong></div>
    </div>
    <h3>Alertas ({alerts.length})</h3>
    {alerts.length === 0 ? <p>No hay alertas activas.</p> : <ul className="movement-history">
      {alerts.map((alert) => <li key={alert.id} className="detail-row">
        <em>{alert.kind === "stock_bajo" ? "Stock bajo" : "Préstamo vencido"}</em>
        <span>{alert.text}</span>
      </li>)}
    </ul>}
  </section>;
}
