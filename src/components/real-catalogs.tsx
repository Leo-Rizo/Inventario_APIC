"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

type Category = Database["public"]["Tables"]["categories"]["Row"];
type Unit = Database["public"]["Tables"]["units"]["Row"];

const db = createClient();

export default function RealCatalogs({ categories, units, onChanged }: { categories: Category[]; units: Unit[]; onChanged: () => Promise<void> }) {
  const [newCategory, setNewCategory] = useState("");
  const [newUnit, setNewUnit] = useState("");
  const [newSymbol, setNewSymbol] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function addCategory(event: React.FormEvent) {
    event.preventDefault(); setError("");
    if (!newCategory.trim()) return setError("Indica el nombre de la categoría.");
    setBusy(true);
    const result = await db.from("categories").insert({ name: newCategory.trim() });
    if (result.error) setError(result.error.message);
    else { setNewCategory(""); await onChanged(); }
    setBusy(false);
  }

  async function addUnit(event: React.FormEvent) {
    event.preventDefault(); setError("");
    if (!newUnit.trim() || !newSymbol.trim()) return setError("Indica el nombre y el símbolo de la unidad.");
    setBusy(true);
    const result = await db.from("units").insert({ name: newUnit.trim(), symbol: newSymbol.trim() });
    if (result.error) setError(result.error.message);
    else { setNewUnit(""); setNewSymbol(""); await onChanged(); }
    setBusy(false);
  }

  return <section className="card real-form real-catalogs">
    {error && <div className="alert failure" role="alert">{error}</div>}
    <h2>Categorías</h2>
    {categories.length === 0 ? <p>Aún no hay categorías.</p> : <ul className="movement-history">
      {categories.map((category) => <li key={category.id} className="detail-row"><strong>{category.name}</strong></li>)}
    </ul>}
    <form onSubmit={addCategory}>
      <label>Nueva categoría<input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} /></label>
      <button className="btn" disabled={busy}>Agregar categoría</button>
    </form>

    <h2>Unidades</h2>
    {units.length === 0 ? <p>Aún no hay unidades.</p> : <ul className="movement-history">
      {units.map((unit) => <li key={unit.id} className="detail-row"><strong>{unit.name}</strong><span>{unit.symbol}</span></li>)}
    </ul>}
    <form onSubmit={addUnit}>
      <label>Nueva unidad<input value={newUnit} onChange={(e) => setNewUnit(e.target.value)} /></label>
      <label>Símbolo<input value={newSymbol} onChange={(e) => setNewSymbol(e.target.value)} /></label>
      <button className="btn" disabled={busy}>Agregar unidad</button>
    </form>
  </section>;
}
