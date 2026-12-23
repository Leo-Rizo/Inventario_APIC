"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, BarChart3, Boxes, BriefcaseBusiness, Clock3, LayoutDashboard, Menu, RefreshCw, RotateCcw, Tag, Truck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import RealMovements from "@/components/real-movements";
import RealLoans from "@/components/real-loans";
import RealObras, { type Obra } from "@/components/real-obras";
import RealObraReport from "@/components/real-obra-report";
import RealDashboard from "@/components/real-dashboard";
import RealProducts from "@/components/real-products";
import RealCatalogs from "@/components/real-catalogs";

type Product = Database["public"]["Tables"]["products"]["Row"];
type Category = Database["public"]["Tables"]["categories"]["Row"];
type Unit = Database["public"]["Tables"]["units"]["Row"];
type Location = Database["public"]["Tables"]["locations"]["Row"];
type Balance = Database["public"]["Views"]["inventory_balances"]["Row"];
type LoanBalance = Database["public"]["Views"]["loan_balances"]["Row"];
type Photo = Database["public"]["Tables"]["product_images"]["Row"];

type Section = "inicio" | "inventario" | "entrada" | "salida" | "transferencia" | "prestamo" | "devolucion" | "obras" | "historial" | "categorias" | "reportes";

const db = createClient();

const groups: { title: string; items: { id: Section; label: string; icon: typeof Boxes }[] }[] = [
  { title: "General", items: [
    { id: "inicio", label: "Inicio", icon: LayoutDashboard },
    { id: "inventario", label: "Inventario", icon: Boxes },
  ] },
  { title: "Operaciones", items: [
    { id: "entrada", label: "Entradas", icon: ArrowDownLeft },
    { id: "salida", label: "Salidas", icon: ArrowUpRight },
    { id: "transferencia", label: "Transferencias", icon: ArrowLeftRight },
    { id: "prestamo", label: "Préstamos", icon: Truck },
    { id: "devolucion", label: "Devoluciones", icon: RotateCcw },
  ] },
  { title: "Gestión", items: [
    { id: "obras", label: "Obras", icon: BriefcaseBusiness },
    { id: "historial", label: "Historial", icon: Clock3 },
    { id: "categorias", label: "Categorías", icon: Tag },
    { id: "reportes", label: "Reportes", icon: BarChart3 },
  ] },
];

const titles: Record<Section, string> = {
  inicio: "Panel general",
  inventario: "Productos y existencias",
  entrada: "Registrar entrada",
  salida: "Registrar salida",
  transferencia: "Transferencia entre ubicaciones",
  prestamo: "Préstamos",
  devolucion: "Devoluciones",
  obras: "Obras",
  historial: "Historial de movimientos",
  categorias: "Categorías y unidades",
  reportes: "Reportes",
};

export default function RealInventory() {
  const router = useRouter();
  const [section, setSection] = useState<Section>("inicio");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [balances, setBalances] = useState<Balance[]>([]);
  const [loanBalances, setLoanBalances] = useState<LoanBalance[]>([]);
  const [obras, setObras] = useState<Obra[]>([]);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dark, setDark] = useState(false);
  const [menu, setMenu] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    const [p, c, u, l, b, i, lb, o] = await Promise.all([
      db.from("products").select("*").order("created_at", { ascending: false }),
      db.from("categories").select("*").order("name"),
      db.from("units").select("*").order("name"),
      db.from("locations").select("*").order("name"),
      db.from("inventory_balances").select("*"),
      db.from("product_images").select("*").order("created_at"),
      db.from("loan_balances").select("*"),
      db.from("obras").select("*").order("name"),
    ]);
    const failed = [p, c, u, l, b, i, lb, o].find((result) => result.error);
    if (failed?.error) setError(`No se pudo cargar el inventario. ${failed.error.message}`);
    else {
      setProducts(p.data ?? []); setCategories(c.data ?? []); setUnits(u.data ?? []);
      setLocations(l.data ?? []); setBalances(b.data ?? []); setPhotos(i.data ?? []);
      setLoanBalances(lb.data ?? []); setObras(o.data ?? []);
      const urls = await Promise.all((i.data ?? []).map(async (photo) => {
        const { data } = await db.storage.from("product-images").createSignedUrl(photo.storage_path, 3600);
        return [photo.id, data?.signedUrl ?? ""] as const;
      }));
      setPhotoUrls(Object.fromEntries(urls));
    }
    setLoading(false);
  }, []);
  useEffect(() => { const timer = setTimeout(() => { void load(); }, 0); return () => clearTimeout(timer); }, [load]);

  const activeObras = obras.filter((obra) => obra.status === "activa");
  const categoryTotals = categories.map((category) => ({
    id: category.id,
    name: category.name,
    total: products
      .filter((product) => product.category_id === category.id && !product.archived_at)
      .reduce((sum, product) => sum + balances.filter((item) => item.product_id === product.id).reduce((n, item) => n + Number(item.quantity ?? 0), 0), 0),
  }));

  function go(id: Section) { setSection(id); setMenu(false); }
  async function signOut() { await db.auth.signOut(); router.replace("/login"); }

  return <div className={`app ${dark ? "dark" : "light"}`}>
    <aside className={`sidebar ${menu ? "open" : ""}`}>
      <div className="side-logo"><Image src="/branding/apic-logo.png" alt="Constructora APIC" width={190} height={90} priority /></div>
      <div className="workspace"><span>A</span><div><strong>Constructora APIC</strong><small>Inventario real</small></div></div>
      <nav aria-label="Navegación principal">
        {groups.map((group) => <div key={group.title}>
          <div className="nav-label">{group.title}</div>
          {group.items.map((item) => <button key={item.id} className={`nav-item ${section === item.id ? "active" : ""}`} onClick={() => go(item.id)}><item.icon size={18} /> {item.label}</button>)}
        </div>)}
      </nav>
      <button className="nav-item logout" onClick={() => void signOut()}>Cerrar sesión</button>
    </aside>
    {menu && <button className="shade" aria-label="Cerrar menú" onClick={() => setMenu(false)} />}
    <div className="shell">
      <header className="topbar">
        <button className="mobile-menu" aria-label="Abrir menú" aria-expanded={menu} onClick={() => setMenu(true)}><Menu size={22} /></button>
        <strong>Inventario APIC</strong>
        <div><button className="plain topbar-refresh" aria-label="Refrescar página" title="Refrescar página" onClick={() => window.location.reload()}><RefreshCw size={16} /> <span>Refrescar</span></button><button className="plain" onClick={() => setDark(!dark)}>Cambiar tema</button><button className="plain" onClick={() => void signOut()}>Salir</button></div>
      </header>
      <main className="content real-inventory">
        <span className="eyebrow">CONSTRUCTORA APIC / {titles[section].toUpperCase()}</span>
        <h1>{titles[section]}</h1>
        {error && <div className="alert failure" role="alert">{error}</div>}

        {section === "inicio" && <RealDashboard products={products} locations={locations} balances={balances} loanBalances={loanBalances} obras={obras} onNavigate={(id) => go(id as Section)} />}
        {section === "inventario" && <RealProducts key="inventario" products={products} categories={categories} units={units} locations={locations} balances={balances} loanBalances={loanBalances} photos={photos} photoUrls={photoUrls} loading={loading} onChanged={load} />}
        {(section === "entrada" || section === "salida" || section === "transferencia") && <RealMovements key={section} mode={section} products={products} locations={locations} obras={activeObras} onChanged={load} />}
        {section === "prestamo" && <RealLoans key="prestamo" mode="prestamo" products={products} locations={locations} obras={activeObras} onChanged={load} />}
        {section === "devolucion" && <RealLoans key="devolucion" mode="devolucion" products={products} locations={locations} obras={activeObras} onChanged={load} />}
        {section === "obras" && <RealObras key="obras" obras={obras} onChanged={load} />}
        {section === "historial" && <RealMovements key="historial" mode="historial" products={products} locations={locations} obras={activeObras} onChanged={load} />}
        {section === "categorias" && <RealCatalogs key="categorias" categories={categories} units={units} onChanged={load} />}
        {section === "reportes" && <>
          <section className="card real-form"><h2>Existencias por categoría</h2>{categoryTotals.length === 0 ? <p>Aún no hay categorías.</p> : <ul className="movement-history">{categoryTotals.map((item) => <li key={item.id} className="detail-row"><strong>{item.name}</strong><span>{item.total} unidades</span></li>)}</ul>}</section>
          <RealObraReport obras={obras} products={products} locations={locations} />
        </>}
      </main>
    </div>
  </div>;
}
