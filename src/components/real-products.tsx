"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";
import ProductQr, { codeFromQr } from "./real-qr";

type Product = Database["public"]["Tables"]["products"]["Row"];
type Category = Database["public"]["Tables"]["categories"]["Row"];
type Unit = Database["public"]["Tables"]["units"]["Row"];
type Location = Database["public"]["Tables"]["locations"]["Row"];
type Balance = Database["public"]["Views"]["inventory_balances"]["Row"];
type LoanBalance = Database["public"]["Views"]["loan_balances"]["Row"];
type Photo = Database["public"]["Tables"]["product_images"]["Row"];

const db = createClient();
const controls = ["consumible", "retornable", "mixto"] as const;

async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No se pudo procesar la imagen.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("No se pudo comprimir la imagen.")), "image/webp", 0.82));
}

export default function RealProducts({
  products, categories, units, locations, balances, loanBalances, photos, photoUrls, loading, onChanged,
}: {
  products: Product[];
  categories: Category[];
  units: Unit[];
  locations: Location[];
  balances: Balance[];
  loanBalances: LoanBalance[];
  photos: Photo[];
  photoUrls: Record<string, string>;
  loading: boolean;
  onChanged: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [view, setView] = useState<"mosaico" | "lista">("mosaico");
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [controlType, setControlType] = useState<string>("consumible");
  const [minimum, setMinimum] = useState("");
  const [initial, setInitial] = useState<Record<string, string>>({});

  const visible = useMemo(() => products.filter((product) =>
    (showArchived || !product.archived_at) &&
    (!categoryFilter || product.category_id === categoryFilter) &&
    `${product.name} ${product.apic_code ?? ""}`.toLowerCase().includes(query.toLowerCase()),
  ), [products, showArchived, categoryFilter, query]);
  const current = products.find((product) => product.id === selected);
  const [qrInput, setQrInput] = useState("");
  // Abre un producto por su código QR o ID APIC. No bloquea ninguna operación.
  function openByQr() {
    const code = codeFromQr(qrInput).toUpperCase();
    if (!code) return;
    const found = products.find((product) => (product.apic_code ?? "").toUpperCase() === code);
    if (!found) {
      setError(`No hay un producto con el código ${code}.`);
      return;
    }
    setError("");
    setQrInput("");
    setShowArchived(true);
    setSelected(found.id);
  }
  function balance(productId: string, locationId?: string) {
    return balances.filter((item) => item.product_id === productId && (!locationId || item.location_id === locationId)).reduce((sum, item) => sum + Number(item.quantity ?? 0), 0);
  }
  function loaned(productId: string, locationId?: string) {
    return loanBalances.filter((item) => item.product_id === productId && (!locationId || item.location_id === locationId)).reduce((sum, item) => sum + Number(item.loaned ?? 0), 0);
  }
  function resetForm() {
    setEditing(null); setName(""); setDescription(""); setCategoryId(""); setUnitId(""); setControlType("consumible"); setMinimum(""); setInitial({});
  }
  function edit(product: Product) {
    setEditing(product.id); setSelected(product.id); setName(product.name); setDescription(product.description ?? "");
    setCategoryId(product.category_id ?? ""); setUnitId(product.unit_id ?? ""); setControlType(product.control_type ?? "consumible");
    setMinimum(product.minimum_stock === null ? "" : String(product.minimum_stock)); setError("");
  }
  async function save(event: React.FormEvent) {
    event.preventDefault(); setError(""); setNotice("");
    if (!name.trim()) return setError("Indica el nombre del producto.");
    if (minimum !== "" && (!Number.isFinite(Number(minimum)) || Number(minimum) < 0)) return setError("El mínimo debe ser cero o mayor.");
    const entries = Object.entries(initial).filter(([, value]) => value !== "").map(([location_id, value]) => ({ location_id, quantity: Number(value) }));
    if (entries.some((item) => !Number.isFinite(item.quantity) || item.quantity < 0 || Math.round(item.quantity * 1000) !== item.quantity * 1000)) return setError("Las cantidades iniciales deben ser positivas y tener hasta tres decimales.");
    setBusy(true);
    const payload = { name: name.trim(), description: description.trim() || null, category_id: categoryId || null, unit_id: unitId || null, control_type: controlType, minimum_stock: minimum === "" ? null : Number(minimum) };
    if (editing) {
      const result = await db.from("products").update(payload).eq("id", editing);
      if (result.error) setError(result.error.message); else { setNotice("Producto actualizado."); resetForm(); await onChanged(); }
    } else {
      const result = await db.rpc("create_product_with_stock", { p_name: payload.name, p_description: payload.description ?? "", p_category_id: payload.category_id, p_unit_id: payload.unit_id, p_control_type: payload.control_type, p_minimum_stock: payload.minimum_stock, p_initial: entries });
      if (result.error) setError(result.error.message); else { setNotice("Producto y existencias iniciales registrados."); resetForm(); setSelected(result.data); await onChanged(); }
    }
    setBusy(false);
  }
  async function archive(product: Product) {
    if (!window.confirm(`¿Archivar ${product.name}?`)) return;
    setBusy(true); setError("");
    const result = await db.from("products").update({ archived_at: new Date().toISOString() }).eq("id", product.id);
    if (result.error) setError(result.error.message); else { setNotice("Producto archivado."); setSelected(null); await onChanged(); }
    setBusy(false);
  }
  async function upload(files: FileList | null) {
    if (!current || !files?.length) return;
    setBusy(true); setError(""); setNotice("");
    const { data: { user } } = await db.auth.getUser();
    if (!user) { setError("La sesión expiró."); setBusy(false); return; }
    let hasCover = photos.some((photo) => photo.product_id === current.id && photo.is_cover);
    for (const file of Array.from(files)) {
      try {
        if (!file.type.startsWith("image/")) throw new Error("Selecciona archivos de imagen.");
        const blob = await compress(file);
        const path = `${current.id}/${crypto.randomUUID()}.webp`;
        const uploaded = await db.storage.from("product-images").upload(path, blob, { contentType: "image/webp", upsert: false });
        if (uploaded.error) throw uploaded.error;
        const recorded = await db.from("product_images").insert({ product_id: current.id, storage_path: path, is_cover: !hasCover, created_by: user.id });
        if (recorded.error) { await db.storage.from("product-images").remove([path]); throw recorded.error; }
        hasCover = true;
      } catch (cause) { setError(cause instanceof Error ? cause.message : "No se pudo subir la fotografía."); break; }
    }
    await onChanged(); setBusy(false);
  }
  async function setCover(photo: Photo) {
    setBusy(true); setError("");
    const previous = photos.find((item) => item.product_id === photo.product_id && item.is_cover);
    if (previous && previous.id !== photo.id) await db.from("product_images").update({ is_cover: false }).eq("id", previous.id);
    const result = await db.from("product_images").update({ is_cover: true }).eq("id", photo.id);
    if (result.error) setError(result.error.message); else await onChanged();
    setBusy(false);
  }
  async function removePhoto(photo: Photo) {
    if (!window.confirm("¿Eliminar esta fotografía?")) return;
    const removed = await db.storage.from("product-images").remove([photo.storage_path]);
    if (removed.error) return setError(removed.error.message);
    const result = await db.from("product_images").delete().eq("id", photo.id);
    if (result.error) setError(result.error.message); else await onChanged();
  }

  return <>
    {notice && <div className="alert" role="status">{notice}</div>}{error && <div className="alert failure" role="alert">{error}</div>}
    <div className="real-toolbar"><input aria-label="Abrir por código QR" placeholder="Código QR o ID APIC" value={qrInput} onChange={(e) => setQrInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); openByQr(); } }} /><input aria-label="Buscar productos" placeholder="Buscar por nombre o ID APIC" value={query} onChange={(e) => setQuery(e.target.value)} /><select aria-label="Filtrar categoría" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}><option value="">Todas las categorías</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select><label><input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> Mostrar archivados</label><div className="view-toggle" role="group" aria-label="Vista de productos"><button type="button" className="plain" aria-pressed={view === "mosaico"} onClick={() => setView("mosaico")}>Mosaico</button><button type="button" className="plain" aria-pressed={view === "lista"} onClick={() => setView("lista")}>Lista</button></div></div>
    {loading ? <p role="status">Cargando inventario...</p> : products.length === 0 ? <div className="empty">Aún no hay productos. Registra el primero.</div> : visible.length === 0 ? <div className="empty">No hay productos con esos filtros.</div> : <div className={view === "lista" ? "real-list" : "real-grid"}>{visible.map((product) => {const cover = photos.find((i) => i.product_id === product.id && i.is_cover); const count = balance(product.id); if (view === "lista") return <button className="card real-row-item" key={product.id} onClick={() => setSelected(product.id)}>{cover && photoUrls[cover.id] && /* eslint-disable @next/next/no-img-element -- signed URLs from private storage */ <img className="real-row-thumb" src={photoUrls[cover.id]} alt="" /> /* eslint-enable @next/next/no-img-element */}<span className="real-row-body"><strong>{product.name}</strong><b>{count} {units.find((u) => u.id === product.unit_id)?.symbol ?? "unidades"}</b><span className="real-row-meta"><small>{product.apic_code ?? "Sin código"}</small><span>{categories.find((c) => c.id === product.category_id)?.name ?? "Sin categoría"}</span>{product.minimum_stock !== null && count < product.minimum_stock && <em>Stock bajo</em>}{product.archived_at && <em>Archivado</em>}</span></span></button>; return <button className="card real-product" key={product.id} onClick={() => setSelected(product.id)}>{cover && photoUrls[cover.id] && /* eslint-disable @next/next/no-img-element -- signed URLs from private storage */ <img src={photoUrls[cover.id]} alt="" /> /* eslint-enable @next/next/no-img-element */}<small>{product.apic_code ?? "Sin código"}</small><strong>{product.name}</strong><span>{categories.find((c) => c.id === product.category_id)?.name ?? "Sin categoría"}</span><b>{count} {units.find((u) => u.id === product.unit_id)?.symbol ?? "unidades"}</b>{product.minimum_stock !== null && count < product.minimum_stock && <em>Stock bajo</em>}{product.archived_at && <em>Archivado</em>}</button>; })}</div>}
    {current && <section className="card real-detail"><div className="real-row"><h2>{current.name}</h2><button className="plain" onClick={() => setSelected(null)}>Cerrar</button></div><p>{current.apic_code} · {current.control_type ?? "Sin tipo"}</p>{current.apic_code && <ProductQr key={current.apic_code} code={current.apic_code} />}<p>{current.description}</p><div className="real-row"><button className="btn" onClick={() => edit(current)}>Editar</button>{!current.archived_at && <button className="btn" disabled={busy} onClick={() => void archive(current)}>Archivar</button>}</div><h3>Existencias por ubicación</h3>{locations.map((loc) => <div className="detail-row" key={loc.id}><span>{loc.name}</span><span>Total {balance(current.id, loc.id)}</span><span>Prestado {loaned(current.id, loc.id)}</span><strong>Disponible {balance(current.id, loc.id) - loaned(current.id, loc.id)}</strong></div>)}<div className="detail-row"><strong>Total</strong><span>Total {balance(current.id)}</span><span>Prestado {loaned(current.id)}</span><strong>Disponible {balance(current.id) - loaned(current.id)}</strong></div><h3>Fotografías</h3><input aria-label="Agregar fotografías" type="file" accept="image/*" multiple disabled={busy} onChange={(e) => void upload(e.target.files)} /><div className="real-photos">{photos.filter((p) => p.product_id === current.id).map((photo) => <div key={photo.id}>{photoUrls[photo.id] && /* eslint-disable @next/next/no-img-element -- signed URLs from private storage */ <img src={photoUrls[photo.id]} alt="Fotografía del producto" /> /* eslint-enable @next/next/no-img-element */}<button onClick={() => void setCover(photo)} disabled={busy || photo.is_cover}>{photo.is_cover ? "Portada" : "Usar como portada"}</button><button onClick={() => void removePhoto(photo)}>Eliminar</button></div>)}</div></section>}
    <section className="card real-form"><h2>{editing ? "Editar producto" : "Registrar producto"}</h2><form onSubmit={save}><label>Nombre<input required value={name} onChange={(e) => setName(e.target.value)} /></label><label>Descripción<textarea value={description} onChange={(e) => setDescription(e.target.value)} /></label><label>Categoría<select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}><option value="">Sin categoría</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Unidad<select value={unitId} onChange={(e) => setUnitId(e.target.value)}><option value="">Sin unidad</option>{units.map((u) => <option key={u.id} value={u.id}>{u.name} ({u.symbol})</option>)}</select></label><label>Tipo de control<select value={controlType} onChange={(e) => setControlType(e.target.value)}>{controls.map((c) => <option key={c} value={c}>{c}</option>)}</select></label><label>Stock mínimo opcional<input type="number" min="0" step="0.001" value={minimum} onChange={(e) => setMinimum(e.target.value)} /></label>{!editing && <fieldset><legend>Cantidad inicial por ubicación</legend>{locations.map((loc) => <label key={loc.id}>{loc.name}<input type="number" min="0" step="0.001" value={initial[loc.id] ?? ""} onChange={(e) => setInitial({ ...initial, [loc.id]: e.target.value })} /></label>)}</fieldset>}<div className="real-row"><button className="btn primary" disabled={busy}>{busy ? "Guardando..." : "Guardar producto"}</button>{editing && <button type="button" className="btn" onClick={resetForm}>Cancelar edición</button>}</div></form></section>
  </>;
}
