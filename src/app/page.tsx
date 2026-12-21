"use client";

import { useState } from "react";
import Image from "next/image";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  Boxes,
  BriefcaseBusiness,
  Check,
  ChevronRight,
  Clock3,
  Grid2X2,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Package,
  Plus,
  RotateCcw,
  Search,
  Sun,
  Tag,
  Truck,
  X,
} from "lucide-react";
import {
  available,
  fmt,
  initialCategories,
  initialLoans,
  initialMovements,
  initialProducts,
  initialProjects,
  locations,
  total,
  type Control,
  type Location,
  type Product,
  type Section,
} from "@/lib/demo";

const navigation: { id: Section; label: string; icon: typeof Package }[] = [
  { id: "inicio", label: "Inicio", icon: LayoutDashboard },
  { id: "inventario", label: "Inventario", icon: Boxes },
  { id: "entrada", label: "Entradas", icon: ArrowDownLeft },
  { id: "salida", label: "Salidas", icon: ArrowUpRight },
  { id: "transferencia", label: "Transferencias", icon: ArrowLeftRight },
  { id: "prestamo", label: "Préstamos", icon: Truck },
  { id: "devolucion", label: "Devoluciones", icon: RotateCcw },
  { id: "obras", label: "Obras", icon: BriefcaseBusiness },
  { id: "historial", label: "Historial", icon: Clock3 },
  { id: "categorias", label: "Categorías", icon: Tag },
  { id: "reportes", label: "Reportes", icon: BarChart3 },
];
const labels: Record<Section, string> = {
  inicio: "Panel general",
  inventario: "Inventario",
  producto: "Ficha de producto",
  formulario: "Producto",
  entrada: "Registrar entrada",
  salida: "Registrar salida",
  transferencia: "Transferencia",
  prestamo: "Préstamo",
  devolucion: "Devolución",
  obras: "Obras",
  historial: "Historial",
  categorias: "Categorías",
  reportes: "Reportes",
};
const actionIds: Section[] = [
  "formulario",
  "entrada",
  "salida",
  "transferencia",
  "prestamo",
  "devolucion",
];
function Badge({
  children,
  warn = false,
}: {
  children: React.ReactNode;
  warn?: boolean;
}) {
  return <span className={`badge ${warn ? "warn" : "good"}`}>{children}</span>;
}
function Empty({ title }: { title: string }) {
  return (
    <div className="empty">
      <Package size={26} />
      <strong>{title}</strong>
      <span>Prueba con otra búsqueda o registra un elemento.</span>
    </div>
  );
}

export default function Home() {
  const [entered, setEntered] = useState(false),
    [dark, setDark] = useState(false),
    [menu, setMenu] = useState(false);
  const [section, setSection] = useState<Section>("inicio"),
    [selected, setSelected] = useState("APIC-001"),
    [editing, setEditing] = useState(false);
  const [products, setProducts] = useState(initialProducts),
    [movements, setMovements] = useState(initialMovements),
    [loans, setLoans] = useState(initialLoans);
  const [categories, setCategories] = useState(initialCategories),
    [projects, setProjects] = useState(initialProjects);
  const [search, setSearch] = useState(""),
    [filter, setFilter] = useState("Todas"),
    [place, setPlace] = useState("Todas"),
    [simple, setSimple] = useState("");
  const [message, setMessage] = useState(""),
    [error, setError] = useState("");
  const [productForm, setProductForm] = useState({
    name: "",
    category: initialCategories[0],
    unit: "pieza",
    control: "Consumible" as Control,
    minimum: "",
    note: "",
  });
  const [form, setForm] = useState({
    productId: "APIC-001",
    quantity: "1",
    from: "Bodega" as Location,
    to: "Oficina" as Location,
    reason: "",
    responsible: "",
    destination: "",
    loanId: "1",
    note: "",
    project: "",
  });
  const active = products.filter((p) => p.status === "Activo"),
    current = products.find((p) => p.id === selected) ?? products[0];
  const stock = active.reduce((n, p) => n + available(p), 0),
    loaned = active.reduce((n, p) => n + p.loaned, 0),
    alerts = active.filter((p) => available(p) < p.minimum).length;
  const filtered = active.filter(
    (p) =>
      (p.name + p.id).toLowerCase().includes(search.toLowerCase()) &&
      (filter === "Todas" || p.category === filter) &&
      (place === "Todas" || p.stock[place as Location] > 0),
  );
  const pending = loans.filter((l) => l.pending > 0),
    formProduct = products.find((p) => p.id === form.productId);
  function go(id: Section) {
    setSection(id);
    setMenu(false);
    setError("");
    setMessage("");
  }
  function success(text: string) {
    setError("");
    setMessage(`${text}. Los cambios son locales a esta demostración.`);
  }
  function startProduct(p?: Product) {
    setEditing(Boolean(p));
    setProductForm(
      p
        ? {
            name: p.name,
            category: p.category,
            unit: p.unit,
            control: p.control,
            minimum: String(p.minimum),
            note: p.note,
          }
        : {
            name: "",
            category: categories[0] ?? "",
            unit: "pieza",
            control: "Consumible",
            minimum: "",
            note: "",
          },
    );
    go("formulario");
  }
  function saveProduct(e: React.FormEvent) {
    e.preventDefault();
    const name = productForm.name.trim(),
      minimum = productForm.minimum ? Number(productForm.minimum) : 0;
    if (!name || !productForm.unit.trim())
      return setError("Completa el nombre y la unidad.");
    if (!Number.isFinite(minimum) || minimum < 0)
      return setError("El mínimo debe ser cero o mayor.");
    if (editing) {
      setProducts((all) =>
        all.map((p) =>
          p.id === selected ? { ...p, ...productForm, name, minimum } : p,
        ),
      );
      go("producto");
      success("Producto actualizado");
    } else {
      const id = `APIC-${String(Math.max(...products.map((p) => Number(p.id.split("-")[1]))) + 1).padStart(3, "0")}`;
      setProducts((all) => [
        ...all,
        {
          id,
          name,
          category: productForm.category,
          unit: productForm.unit.trim(),
          control: productForm.control,
          minimum,
          note: productForm.note,
          stock: { Oficina: 0, Pasillo: 0, Bodega: 0 },
          loaned: 0,
          status: "Activo",
        },
      ]);
      setSelected(id);
      go("producto");
      success("Producto creado");
    }
  }
  function record(
    type: string,
    product: Product,
    quantity: number,
    from: string,
    to: string,
  ) {
    setMovements((all) => [
      {
        id: Date.now(),
        type,
        product: product.name,
        quantity,
        from,
        to,
        date: "Ahora",
        note: form.reason || form.note,
      },
      ...all,
    ]);
  }
  function saveOperation(e: React.FormEvent) {
    e.preventDefault();
    const quantity = Number(form.quantity),
      p = formProduct;
    if (!Number.isFinite(quantity) || quantity <= 0)
      return setError("La cantidad debe ser mayor que cero.");
    if (section === "devolucion") {
      const loan = pending.find((l) => String(l.id) === form.loanId);
      if (!loan) return setError("Selecciona un préstamo pendiente.");
      if (quantity > loan.pending)
        return setError("La devolución supera la cantidad pendiente.");
      const item = products.find((x) => x.id === loan.productId)!;
      setProducts((all) =>
        all.map((x) =>
          x.id === item.id
            ? {
                ...x,
                loaned: x.loaned - quantity,
                stock: { ...x.stock, [form.to]: x.stock[form.to] + quantity },
              }
            : x,
        ),
      );
      setLoans((all) =>
        all.map((x) =>
          x.id === loan.id ? { ...x, pending: x.pending - quantity } : x,
        ),
      );
      record("Devolución", item, quantity, loan.destination, form.to);
      success("Devolución registrada");
      return;
    }
    if (!p) return setError("Selecciona un producto.");
    if (section !== "entrada" && quantity > p.stock[form.from])
      return setError(
        `Solo hay ${fmt(p.stock[form.from])} disponibles en ${form.from}.`,
      );
    if (section === "transferencia" && form.from === form.to)
      return setError("Selecciona ubicaciones distintas.");
    if (section === "salida" && !form.reason.trim())
      return setError("El motivo de salida es obligatorio.");
    if (
      section === "prestamo" &&
      (!form.responsible.trim() || !form.destination.trim())
    )
      return setError("Indica responsable y destino.");
    setProducts((all) =>
      all.map((x) => {
        if (x.id !== p.id) return x;
        const next = { ...x.stock };
        if (section === "entrada") next[form.to] += quantity;
        else next[form.from] -= quantity;
        if (section === "transferencia") next[form.to] += quantity;
        return {
          ...x,
          stock: next,
          loaned: x.loaned + (section === "prestamo" ? quantity : 0),
        };
      }),
    );
    if (section === "prestamo")
      setLoans((all) => [
        {
          id: Date.now(),
          productId: p.id,
          responsible: form.responsible,
          destination: form.destination,
          pending: quantity,
          date: "Hoy",
          due: "",
          note: form.note,
        },
        ...all,
      ]);
    record(
      labels[section],
      p,
      quantity,
      section === "entrada" ? "—" : form.from,
      section === "salida"
        ? "—"
        : section === "prestamo"
          ? form.destination
          : form.to,
    );
    success(`${labels[section]} registrada`);
  }
  const theme = `app ${dark ? "dark" : "light"}`;
  if (!entered)
    return (
      <div className={theme}>
        <div className="login">
          <div className="login-art">
            <div className="login-logo">
              <Image
                src="/branding/apic-logo.png"
                alt="Constructora APIC"
                width={640}
                height={320}
                priority
              />
            </div>
            <div>
              <span className="eyebrow">PLATAFORMA INTERNA</span>
              <h1>
                Todo tu inventario,
                <br />
                en un solo lugar.
              </h1>
              <p>
                Control visual de materiales, herramientas y movimientos para tu
                equipo.
              </p>
            </div>
            <small>Constructora APIC · Demostración visual</small>
          </div>
          <div className="login-right">
            <div className="login-fields">
              <span className="eyebrow">BIENVENIDO</span>
              <h2>Accede al inventario</h2>
              <p>Explora la interfaz con datos de ejemplo.</p>
              <div className="demo-warning">
                Vista de demostración. Este formulario no autentica ni protege
                información.
              </div>
              <label>
                Correo electrónico
                <input type="email" placeholder="tu.correo@ejemplo.com" />
              </label>
              <label>
                Contraseña
                <input type="password" placeholder="••••••••" />
              </label>
              <button
                className="btn primary"
                onClick={() => {
                  setEntered(true);
                  success("Sesión de demostración iniciada");
                }}
              >
                Explorar demostración <ArrowRight size={18} />
              </button>
              <button className="plain" onClick={() => setDark(!dark)}>
                {dark ? <Sun size={16} /> : <Moon size={16} />} Cambiar tema
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  return (
    <div className={theme}>
      <aside className={`sidebar ${menu ? "open" : ""}`}>
        <div className="side-logo">
          <Image
            src="/branding/apic-logo.png"
            alt="Constructora APIC"
            width={190}
            height={90}
            priority
          />
        </div>
        <div className="workspace">
          <span>A</span>
          <div>
            <strong>Constructora APIC</strong>
            <small>Espacio de demostración</small>
          </div>
        </div>
        <nav aria-label="Navegación principal">
          {navigation.map((item, i) => (
            <div key={item.id}>
              {[0, 2, 7].includes(i) && (
                <small className="nav-label">
                  {i === 0 ? "GENERAL" : i === 2 ? "OPERACIONES" : "GESTIÓN"}
                </small>
              )}
              <button
                className={`nav-item ${section === item.id || (item.id === "inventario" && ["producto", "formulario"].includes(section)) ? "active" : ""}`}
                onClick={() => go(item.id)}
              >
                <item.icon size={18} />
                {item.label}
              </button>
            </div>
          ))}
        </nav>
        <button className="nav-item logout" onClick={() => setEntered(false)}>
          <LogOut size={18} /> Salir de la demo
        </button>
      </aside>
      {menu && (
        <button
          className="shade"
          aria-label="Cerrar menú"
          onClick={() => setMenu(false)}
        />
      )}
      <div className="body">
        <header className="topbar">
          <button
            className="mobile-menu"
            aria-label="Abrir menú"
            onClick={() => setMenu(true)}
          >
            <Menu size={22} />
          </button>
          <span>
            Inventario <ChevronRight size={14} />{" "}
            <strong>{labels[section]}</strong>
          </span>
          <div>
            <span className="demo-pill">● Modo demostración</span>
            <button
              className="icon-btn"
              aria-label="Cambiar tema"
              onClick={() => setDark(!dark)}
            >
              {dark ? <Sun size={19} /> : <Moon size={19} />}
            </button>
            <button
              className="icon-btn"
              aria-label="Notificaciones"
              onClick={() => success("Sin notificaciones nuevas")}
            >
              <Bell size={19} />
            </button>
            <b className="avatar">AP</b>
          </div>
        </header>
        <main className="main">
          <div className="page-head">
            <div>
              <span className="eyebrow">
                CONSTRUCTORA APIC / {labels[section].toUpperCase()}
              </span>
              <h1>{labels[section]}</h1>
              <p>
                {section === "inicio"
                  ? "Una vista clara de todo lo que ocurre en tu inventario."
                  : "Datos sintéticos para revisar la experiencia de uso."}
              </p>
            </div>
            {["inicio", "inventario"].includes(section) && (
              <button className="btn primary" onClick={() => startProduct()}>
                <Plus size={18} /> Nuevo producto
              </button>
            )}
          </div>
          {message && (
            <div className="alert success" role="status">
              <Check size={17} />
              {message}
              <button onClick={() => setMessage("")} aria-label="Cerrar aviso">
                <X size={15} />
              </button>
            </div>
          )}
          {error && (
            <div className="alert failure" role="alert">
              {error}
              <button onClick={() => setError("")} aria-label="Cerrar error">
                <X size={15} />
              </button>
            </div>
          )}
          {section === "inicio" && (
            <>
              <div className="metrics">
                <Metric
                  label="Productos activos"
                  value={active.length}
                  icon={Boxes}
                  note="En el catálogo"
                />
                <Metric
                  label="Unidades disponibles"
                  value={fmt(stock)}
                  icon={Grid2X2}
                  note="En todas las ubicaciones"
                />
                <Metric
                  label="Unidades prestadas"
                  value={fmt(loaned)}
                  icon={Truck}
                  note="Pendientes de devolución"
                />
                <Metric
                  label="Alertas de stock"
                  value={alerts}
                  icon={Bell}
                  note="Por debajo del mínimo"
                />
              </div>
              <div className="columns">
                <section className="card">
                  <div className="card-head">
                    <div>
                      <span className="eyebrow">ACCESOS DIRECTOS</span>
                      <h2>Acciones rápidas</h2>
                    </div>
                  </div>
                  <div className="quick-grid">
                    {actionIds.map((id) => {
                      const ItemIcon =
                        id === "formulario"
                          ? Plus
                          : navigation.find((x) => x.id === id)!.icon;
                      return (
                        <button
                          className="quick"
                          key={id}
                          onClick={() =>
                            id === "formulario" ? startProduct() : go(id)
                          }
                        >
                          <span>
                            <ItemIcon size={19} />
                          </span>
                          <b>
                            {id === "formulario"
                              ? "Nuevo producto"
                              : labels[id]}
                          </b>
                          <ArrowRight size={15} />
                        </button>
                      );
                    })}
                  </div>
                </section>
                <section className="card">
                  <div className="card-head">
                    <div>
                      <span className="eyebrow">DISTRIBUCIÓN</span>
                      <h2>Por ubicación</h2>
                    </div>
                  </div>
                  {locations.map((l) => (
                    <div className="location" key={l}>
                      <b>{l}</b>
                      <span>
                        {fmt(active.reduce((n, p) => n + p.stock[l], 0))}{" "}
                        unidades
                      </span>
                      <div>
                        <i
                          style={{
                            width: `${Math.max(6, (active.reduce((n, p) => n + p.stock[l], 0) / Math.max(stock, 1)) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </section>
              </div>
              <section className="card">
                <div className="card-head">
                  <div>
                    <span className="eyebrow">ACTIVIDAD</span>
                    <h2>Movimientos recientes</h2>
                  </div>
                  <button className="link" onClick={() => go("historial")}>
                    Ver historial →
                  </button>
                </div>
                <MovementRows items={movements.slice(0, 4)} />
              </section>
            </>
          )}
          {section === "inventario" && (
            <section className="card">
              <div className="toolbar">
                <label className="search">
                  <Search size={18} />
                  <input
                    aria-label="Buscar productos"
                    placeholder="Buscar producto o código..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </label>
                <div className="filters">
                  <select
                    aria-label="Filtrar categoría"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    <option>Todas</option>
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    aria-label="Filtrar ubicación"
                    value={place}
                    onChange={(e) => setPlace(e.target.value)}
                  >
                    <option>Todas</option>
                    {locations.map((l) => (
                      <option key={l}>{l}</option>
                    ))}
                  </select>
                </div>
              </div>
              {filtered.length ? (
                <>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Producto</th>
                          <th>Categoría</th>
                          <th>Ubicaciones</th>
                          <th>Disponible</th>
                          <th>Prestado</th>
                          <th>Total</th>
                          <th>Estado</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.map((p) => (
                          <tr
                            key={p.id}
                            onClick={() => {
                              setSelected(p.id);
                              go("producto");
                            }}
                          >
                            <td>
                              <div className="product-name">
                                <span>
                                  <Package size={19} />
                                </span>
                                <div>
                                  <b>{p.name}</b>
                                  <small>{p.id}</small>
                                </div>
                              </div>
                            </td>
                            <td>{p.category}</td>
                            <td>
                              {locations
                                .filter((l) => p.stock[l] > 0)
                                .join(", ") || "—"}
                            </td>
                            <td>
                              <b>{fmt(available(p))}</b> {p.unit}
                            </td>
                            <td>{fmt(p.loaned)}</td>
                            <td>{fmt(total(p))}</td>
                            <td>
                              <Badge warn={available(p) < p.minimum}>
                                {available(p) < p.minimum
                                  ? "Stock bajo"
                                  : "Disponible"}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="table-foot">
                    Mostrando {filtered.length} de {active.length} productos
                  </div>
                </>
              ) : (
                <Empty title="No hay resultados" />
              )}
            </section>
          )}
          {section === "producto" && current && (
            <>
              <button className="back" onClick={() => go("inventario")}>
                ← Volver al inventario
              </button>
              <section className="card detail-title">
                <span className="product-large">
                  <Package size={28} />
                </span>
                <div>
                  <span className="eyebrow">
                    {current.id} · {current.category}
                  </span>
                  <h2>{current.name}</h2>
                  <Badge warn={available(current) < current.minimum}>
                    {available(current) < current.minimum
                      ? "Stock bajo"
                      : "Activo"}
                  </Badge>
                </div>
                <button
                  className="btn secondary"
                  onClick={() => startProduct(current)}
                >
                  Editar producto
                </button>
              </section>
              <div className="metrics">
                <Metric
                  label="Disponible"
                  value={fmt(available(current))}
                  icon={Grid2X2}
                  note={current.unit}
                />
                <Metric
                  label="Prestado"
                  value={fmt(current.loaned)}
                  icon={Truck}
                  note={current.unit}
                />
                <Metric
                  label="Total"
                  value={fmt(total(current))}
                  icon={Boxes}
                  note={current.unit}
                />
                <Metric
                  label="Mínimo"
                  value={fmt(current.minimum)}
                  icon={Bell}
                  note={current.unit}
                />
              </div>
              <div className="columns">
                <section className="card">
                  <h2>Existencias por ubicación</h2>
                  {locations.map((l) => (
                    <div className="detail-row" key={l}>
                      <span>{l}</span>
                      <b>
                        {fmt(current.stock[l])} {current.unit}
                      </b>
                    </div>
                  ))}
                </section>
                <section className="card">
                  <h2>Información del producto</h2>
                  {[
                    ["Tipo de control", current.control],
                    ["Categoría", current.category],
                    ["Unidad", current.unit],
                    ["Observaciones", current.note || "—"],
                  ].map(([a, b]) => (
                    <div className="detail-row" key={a}>
                      <span>{a}</span>
                      <b>{b}</b>
                    </div>
                  ))}
                </section>
              </div>
              <div className="button-row">
                <button className="btn primary" onClick={() => go("entrada")}>
                  Registrar entrada
                </button>
                <button className="btn secondary" onClick={() => go("salida")}>
                  Registrar salida
                </button>
                <button
                  className="btn secondary"
                  onClick={() => go("prestamo")}
                >
                  Prestar
                </button>
              </div>
            </>
          )}
          {section === "formulario" && (
            <form className="card form-card" onSubmit={saveProduct}>
              <h2>{editing ? "Editar producto" : "Nuevo producto"}</h2>
              <div className="form-grid">
                <label>
                  Nombre del producto *
                  <input
                    value={productForm.name}
                    onChange={(e) =>
                      setProductForm({ ...productForm, name: e.target.value })
                    }
                    placeholder="Ej. Taladro percutor"
                  />
                </label>
                <label>
                  Categoría *
                  <select
                    value={productForm.category}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        category: e.target.value,
                      })
                    }
                  >
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Unidad de medida *
                  <input
                    value={productForm.unit}
                    onChange={(e) =>
                      setProductForm({ ...productForm, unit: e.target.value })
                    }
                  />
                </label>
                <label>
                  Tipo de control
                  <select
                    value={productForm.control}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        control: e.target.value as Control,
                      })
                    }
                  >
                    <option>Consumible</option>
                    <option>Retornable</option>
                    <option>Mixto</option>
                  </select>
                </label>
                <label>
                  Stock mínimo
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={productForm.minimum}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        minimum: e.target.value,
                      })
                    }
                    placeholder="Opcional"
                  />
                </label>
                <label>
                  Observaciones
                  <input
                    value={productForm.note}
                    onChange={(e) =>
                      setProductForm({ ...productForm, note: e.target.value })
                    }
                    placeholder="Opcional"
                  />
                </label>
              </div>
              <div className="form-end">
                <p>El identificador APIC se asigna automáticamente.</p>
                <button className="btn primary">
                  {editing ? "Guardar cambios" : "Crear producto"}
                </button>
              </div>
            </form>
          )}
          {[
            "entrada",
            "salida",
            "transferencia",
            "prestamo",
            "devolucion",
          ].includes(section) && (
            <div className="columns">
              <form className="card form-card" onSubmit={saveOperation}>
                <span className="eyebrow">OPERACIÓN DE DEMOSTRACIÓN</span>
                <h2>{labels[section]}</h2>
                <div className="form-grid">
                  <label>
                    {section === "devolucion"
                      ? "Préstamo pendiente *"
                      : "Producto *"}
                    {section === "devolucion" ? (
                      <select
                        aria-label="Préstamo pendiente"
                        value={form.loanId}
                        onChange={(e) =>
                          setForm({ ...form, loanId: e.target.value })
                        }
                      >
                        {pending.map((l) => (
                          <option key={l.id} value={l.id}>
                            {products.find((p) => p.id === l.productId)?.name} ·{" "}
                            {l.responsible} ({fmt(l.pending)})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <select
                        value={form.productId}
                        onChange={(e) =>
                          setForm({ ...form, productId: e.target.value })
                        }
                      >
                        {active.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </label>
                  <label>
                    Cantidad *
                    <input
                      type="number"
                      min="0.01"
                      step="any"
                      value={form.quantity}
                      onChange={(e) =>
                        setForm({ ...form, quantity: e.target.value })
                      }
                    />
                  </label>
                  {section !== "entrada" && section !== "devolucion" && (
                    <label>
                      Ubicación de origen *
                      <select
                        value={form.from}
                        onChange={(e) =>
                          setForm({ ...form, from: e.target.value as Location })
                        }
                      >
                        {locations.map((l) => (
                          <option key={l}>{l}</option>
                        ))}
                      </select>
                    </label>
                  )}
                  {["entrada", "transferencia", "devolucion"].includes(
                    section,
                  ) && (
                    <label>
                      Ubicación de destino *
                      <select
                        value={form.to}
                        onChange={(e) =>
                          setForm({ ...form, to: e.target.value as Location })
                        }
                      >
                        {locations.map((l) => (
                          <option key={l}>{l}</option>
                        ))}
                      </select>
                    </label>
                  )}
                  {section === "salida" && (
                    <label>
                      Motivo de salida *
                      <input
                        value={form.reason}
                        onChange={(e) =>
                          setForm({ ...form, reason: e.target.value })
                        }
                        placeholder="Describe el motivo"
                      />
                    </label>
                  )}
                  {section === "prestamo" && (
                    <>
                      <label>
                        Responsable *
                        <input
                          value={form.responsible}
                          onChange={(e) =>
                            setForm({ ...form, responsible: e.target.value })
                          }
                        />
                      </label>
                      <label>
                        Destino *
                        <input
                          value={form.destination}
                          onChange={(e) =>
                            setForm({ ...form, destination: e.target.value })
                          }
                        />
                      </label>
                    </>
                  )}
                  {["entrada", "salida", "prestamo"].includes(section) && (
                    <label>
                      Obra (opcional)
                      <select
                        value={form.project}
                        onChange={(e) =>
                          setForm({ ...form, project: e.target.value })
                        }
                      >
                        <option value="">Sin obra</option>
                        {projects.map((p) => (
                          <option key={p}>{p}</option>
                        ))}
                      </select>
                    </label>
                  )}
                  <label>
                    Observaciones
                    <input
                      value={form.note}
                      onChange={(e) =>
                        setForm({ ...form, note: e.target.value })
                      }
                    />
                  </label>
                </div>
                <div className="form-end">
                  <p>Los cambios se reinician al recargar la página.</p>
                  <button className="btn primary">
                    Confirmar {labels[section].toLowerCase()}
                  </button>
                </div>
              </form>
              <section className="card context">
                <span className="eyebrow">REFERENCIA</span>
                <h2>
                  {section === "devolucion"
                    ? "Préstamos pendientes"
                    : "Disponibilidad actual"}
                </h2>
                {section === "devolucion" ? (
                  pending.length ? (
                    pending.map((l) => (
                      <div className="detail-row" key={l.id}>
                        <span>
                          {products.find((p) => p.id === l.productId)?.name}
                        </span>
                        <b>{fmt(l.pending)} pendientes</b>
                      </div>
                    ))
                  ) : (
                    <Empty title="Sin préstamos pendientes" />
                  )
                ) : (
                  formProduct && (
                    <>
                      {locations.map((l) => (
                        <div className="detail-row" key={l}>
                          <span>{l}</span>
                          <b>
                            {fmt(formProduct.stock[l])} {formProduct.unit}
                          </b>
                        </div>
                      ))}
                      <div className="detail-row">
                        <span>Total disponible</span>
                        <b>{fmt(available(formProduct))}</b>
                      </div>
                    </>
                  )
                )}
                <div className="demo-warning">
                  Operación local con datos sintéticos.
                </div>
              </section>
            </div>
          )}
          {(section === "obras" || section === "categorias") && (
            <div className="columns">
              <section className="card">
                <h2>{labels[section]} de ejemplo</h2>
                {(section === "obras" ? projects : categories).map((item) => (
                  <div className="list-row" key={item}>
                    <span>
                      <BriefcaseBusiness size={18} />
                    </span>
                    <b>{item}</b>
                    <Badge>Activo</Badge>
                  </div>
                ))}
              </section>
              <form
                className="card form-card"
                onSubmit={(e) => {
                  e.preventDefault();
                  const value = simple.trim();
                  if (!value) return setError("Escribe un nombre.");
                  if (
                    (section === "obras" ? projects : categories).some(
                      (x) => x.toLowerCase() === value.toLowerCase(),
                    )
                  )
                    return setError("El nombre ya existe.");
                  if (section === "obras") setProjects([...projects, value]);
                  else setCategories([...categories, value]);
                  setSimple("");
                  success(
                    `${section === "obras" ? "Obra" : "Categoría"} agregada`,
                  );
                }}
              >
                <h2>Agregar {section === "obras" ? "obra" : "categoría"}</h2>
                <label>
                  Nombre *
                  <input
                    value={simple}
                    onChange={(e) => setSimple(e.target.value)}
                  />
                </label>
                <button className="btn primary">
                  <Plus size={17} /> Agregar
                </button>
              </form>
            </div>
          )}
          {section === "historial" && (
            <section className="card">
              <div className="card-head">
                <h2>Actividad reciente</h2>
                <span>{movements.length} movimientos</span>
              </div>
              <MovementRows items={movements} />
            </section>
          )}
          {section === "reportes" && (
            <>
              <div className="metrics">
                <Metric
                  label="Productos"
                  value={active.length}
                  icon={Boxes}
                  note="Catálogo"
                />
                <Metric
                  label="Disponible"
                  value={fmt(stock)}
                  icon={Grid2X2}
                  note="Todas las ubicaciones"
                />
                <Metric
                  label="Prestado"
                  value={fmt(loaned)}
                  icon={Truck}
                  note="Pendiente"
                />
                <Metric
                  label="Movimientos"
                  value={movements.length}
                  icon={Clock3}
                  note="En esta sesión"
                />
              </div>
              <section className="card">
                <div className="card-head">
                  <h2>Existencias por categoría</h2>
                  <button
                    className="btn secondary"
                    onClick={() =>
                      success("Exportación disponible en una fase posterior")
                    }
                  >
                    Exportar
                  </button>
                </div>
                {categories.map((c) => (
                  <div className="detail-row" key={c}>
                    <span>{c}</span>
                    <b>
                      {fmt(
                        active
                          .filter((p) => p.category === c)
                          .reduce((n, p) => n + available(p), 0),
                      )}{" "}
                      disponibles
                    </b>
                  </div>
                ))}
              </section>
            </>
          )}
        </main>
      </div>
      <nav className="bottom-nav" aria-label="Navegación móvil">
        {[
          navigation[0],
          navigation[1],
          { id: "entrada" as Section, label: "Entrada", icon: Plus },
          navigation[8],
          navigation[10],
        ].map((item) => (
          <button
            key={item.id}
            className={section === item.id ? "active" : ""}
            onClick={() => go(item.id)}
          >
            <item.icon size={20} />
            <small>{item.label}</small>
          </button>
        ))}
      </nav>
    </div>
  );
}
function Metric({
  label,
  value,
  icon: Icon,
  note,
}: {
  label: string;
  value: number | string;
  icon: typeof Package;
  note: string;
}) {
  return (
    <div className="card metric">
      <div>
        <span>{label}</span>
        <i>
          <Icon size={20} />
        </i>
      </div>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}
function MovementRows({ items }: { items: typeof initialMovements }) {
  return items.length ? (
    <div>
      {items.map((m) => (
        <div className="movement" key={m.id}>
          <span className="move-icon">
            <ArrowLeftRight size={18} />
          </span>
          <div>
            <b>
              {m.type} · {m.product}
            </b>
            <small>
              {m.from} → {m.to} · {m.note}
            </small>
          </div>
          <strong>{fmt(m.quantity)}</strong>
          <small>{m.date}</small>
        </div>
      ))}
    </div>
  ) : (
    <Empty title="Sin movimientos" />
  );
}
