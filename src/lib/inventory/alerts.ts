// Alertas de inventario calculadas en el cliente a partir de datos ya filtrados por RLS.
// Son funciones puras: no leen la base ni guardan estado.

export type ProductRef = {
  id: string;
  name: string;
  minimum_stock: number | null;
  archived_at: string | null;
};

export type LoanRef = {
  id: string;
  product_id: string;
  responsible: string;
  destination: string;
  expected_return_on: string | null;
};

export type StockAlert = {
  id: string;
  kind: "stock_bajo" | "prestamo_vencido";
  text: string;
};

export function lowStockAlerts(products: ProductRef[], totalOf: (productId: string) => number): StockAlert[] {
  return products
    .filter((product) => !product.archived_at && product.minimum_stock !== null && totalOf(product.id) < product.minimum_stock)
    .map((product) => ({
      id: `stock-${product.id}`,
      kind: "stock_bajo" as const,
      text: `${product.name}: existencias ${totalOf(product.id)}, por debajo del mínimo ${product.minimum_stock}`,
    }));
}

// `today` es una fecha YYYY-MM-DD; la comparación de cadenas en ese formato es cronológica.
export function overdueLoanAlerts(loans: LoanRef[], pendingOf: (loanId: string) => number, today: string): StockAlert[] {
  return loans
    .filter((loan) => loan.expected_return_on !== null && loan.expected_return_on < today && pendingOf(loan.id) > 0)
    .map((loan) => ({
      id: `loan-${loan.id}`,
      kind: "prestamo_vencido" as const,
      text: `${loan.responsible} → ${loan.destination}: vencido el ${loan.expected_return_on}, pendiente ${pendingOf(loan.id)}`,
    }));
}

export function localToday(now: Date = new Date()): string {
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
