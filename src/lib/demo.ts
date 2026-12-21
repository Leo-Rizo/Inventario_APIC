export type Control = "Consumible" | "Retornable" | "Mixto";
export type Location = "Oficina" | "Pasillo" | "Bodega";
export type Section =
  | "inicio"
  | "inventario"
  | "producto"
  | "formulario"
  | "entrada"
  | "salida"
  | "transferencia"
  | "prestamo"
  | "devolucion"
  | "obras"
  | "historial"
  | "categorias"
  | "reportes";
export type Product = {
  id: string;
  name: string;
  category: string;
  unit: string;
  control: Control;
  minimum: number;
  stock: Record<Location, number>;
  loaned: number;
  status: "Activo" | "Archivado";
  note: string;
};
export type Movement = {
  id: number;
  type: string;
  product: string;
  quantity: number;
  from: string;
  to: string;
  date: string;
  note: string;
};
export type Loan = {
  id: number;
  productId: string;
  responsible: string;
  destination: string;
  pending: number;
  date: string;
  due: string;
  note: string;
};
export const locations: Location[] = ["Oficina", "Pasillo", "Bodega"];
export const initialCategories = [
  "Herramientas",
  "Material eléctrico",
  "Seguridad",
  "Consumibles",
  "Equipos",
];
export const initialProjects = [
  "Proyecto Horizonte",
  "Torre Norte",
  "Centro Logístico",
];
export const initialProducts: Product[] = [
  {
    id: "APIC-001",
    name: "Taladro percutor 20V",
    category: "Herramientas",
    unit: "pieza",
    control: "Retornable",
    minimum: 2,
    stock: { Oficina: 1, Pasillo: 0, Bodega: 7 },
    loaned: 2,
    status: "Activo",
    note: "Equipo demostrativo",
  },
  {
    id: "APIC-002",
    name: "Cable THW calibre 12",
    category: "Material eléctrico",
    unit: "metro",
    control: "Consumible",
    minimum: 100,
    stock: { Oficina: 0, Pasillo: 75, Bodega: 185 },
    loaned: 0,
    status: "Activo",
    note: "Datos sintéticos",
  },
  {
    id: "APIC-003",
    name: "Casco de seguridad",
    category: "Seguridad",
    unit: "pieza",
    control: "Mixto",
    minimum: 12,
    stock: { Oficina: 5, Pasillo: 8, Bodega: 4 },
    loaned: 3,
    status: "Activo",
    note: "Datos sintéticos",
  },
  {
    id: "APIC-004",
    name: "Guantes de trabajo",
    category: "Consumibles",
    unit: "par",
    control: "Consumible",
    minimum: 20,
    stock: { Oficina: 4, Pasillo: 0, Bodega: 10 },
    loaned: 0,
    status: "Activo",
    note: "Datos sintéticos",
  },
  {
    id: "APIC-005",
    name: "Nivel láser",
    category: "Equipos",
    unit: "pieza",
    control: "Retornable",
    minimum: 1,
    stock: { Oficina: 0, Pasillo: 1, Bodega: 2 },
    loaned: 1,
    status: "Activo",
    note: "Datos sintéticos",
  },
];
export const initialMovements: Movement[] = [
  {
    id: 1,
    type: "Entrada",
    product: "Cable THW calibre 12",
    quantity: 60,
    from: "—",
    to: "Bodega",
    date: "Hoy, 09:42",
    note: "Recepción de muestra",
  },
  {
    id: 2,
    type: "Préstamo",
    product: "Taladro percutor 20V",
    quantity: 2,
    from: "Bodega",
    to: "Proyecto Horizonte",
    date: "Ayer, 16:18",
    note: "Uso de demostración",
  },
  {
    id: 3,
    type: "Transferencia",
    product: "Casco de seguridad",
    quantity: 3,
    from: "Bodega",
    to: "Pasillo",
    date: "Ayer, 11:30",
    note: "Reubicación de muestra",
  },
];
export const initialLoans: Loan[] = [
  {
    id: 1,
    productId: "APIC-001",
    responsible: "Responsable de muestra",
    destination: "Proyecto Horizonte",
    pending: 2,
    date: "Ayer",
    due: "",
    note: "Préstamo sintético",
  },
  {
    id: 2,
    productId: "APIC-003",
    responsible: "Equipo de muestra",
    destination: "Torre Norte",
    pending: 3,
    date: "Ayer",
    due: "",
    note: "Préstamo sintético",
  },
  {
    id: 3,
    productId: "APIC-005",
    responsible: "Responsable de muestra",
    destination: "Centro Logístico",
    pending: 1,
    date: "Ayer",
    due: "",
    note: "Préstamo sintético",
  },
];
export const available = (product: Product) =>
  locations.reduce((sum, location) => sum + product.stock[location], 0);
export const total = (product: Product) => available(product) + product.loaned;
export const fmt = (value: number) =>
  new Intl.NumberFormat("es-MX", { maximumFractionDigits: 2 }).format(value);
