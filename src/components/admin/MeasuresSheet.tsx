"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, useTransition } from "react";
import { Check, Download, Search, Upload, X } from "lucide-react";
import { saveDimensions } from "@/app/admin/actions";
import { searchable } from "@/lib/format";
import { hasDims } from "@/lib/dims";
import type { Category, Product } from "@/lib/types";
import { ProductImage } from "../ProductImage";

type View = "aprox" | "sin" | "todas";
type Row = { sku: string; dimensions: string; approx: boolean };

const COLS = ["SKU", "Producto", "Categoría", "Medidas actuales", "Estado", "Medidas reales (completar)"];
const esc = (v: string) => (/[;"\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

/** Lee un CSV separado por «;» o «,» (con comillas), como lo exporta Excel o Google Sheets. */
function parseCsv(text: string): string[][] {
  const first = text.split(/\r?\n/)[0] ?? "";
  const sep = (first.match(/;/g)?.length ?? 0) >= (first.match(/,/g)?.length ?? 0) ? ";" : ",";
  const out: string[][] = [];
  let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; continue; }
    if (c === '"') q = true;
    else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(cell); out.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); out.push(row); }
  return out.filter((r) => r.some((x) => x.trim()));
}

/** Medidas: confirmar las aproximadas y completar las que faltan, una por una o con la planilla. */
export function MeasuresSheet({ products, categories }: { products: Product[]; categories: Category[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [view, setView] = useState<View>("aprox");
  const [q, setQ] = useState("");
  const [edits, setEdits] = useState<Record<string, Row>>({});
  const [preview, setPreview] = useState<{ rows: Row[]; unknown: string[] } | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const cat = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);
  const bySku = useMemo(() => new Map(products.map((p) => [p.sku.toUpperCase(), p])), [products]);

  const live = (p: Product) => p.visible && !p.staged;
  const count = {
    aprox: products.filter((p) => hasDims(p) && p.dimensions_approx).length,
    sin: products.filter((p) => !hasDims(p)).length,
    sinLive: products.filter((p) => live(p) && !hasDims(p)).length,
    ok: products.filter((p) => hasDims(p) && !p.dimensions_approx).length,
  };
  const rows = useMemo(() => {
    const w = searchable(q).split(" ").filter(Boolean);
    return products
      .filter((p) => (view === "aprox" ? hasDims(p) && p.dimensions_approx : view === "sin" ? !hasDims(p) : true))
      .filter((p) => !w.length || w.every((x) => searchable(`${p.name} ${p.sku} ${cat.get(p.category_id ?? "") ?? ""}`).includes(x)))
      .sort((a, b) => a.sku.localeCompare(b.sku));
  }, [products, view, q, cat]);

  const download = () => {
    const body = rows.map((p) => [p.sku, p.name, cat.get(p.category_id ?? "") ?? "", p.dimensions, !hasDims(p) ? "Sin medidas" : p.dimensions_approx ? "Aproximadas" : "Confirmadas", ""].map(esc).join(";"));
    const blob = new Blob(["﻿" + [COLS.join(";"), ...body].join("\r\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `saggio-medidas-${view}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const readFile = async (f: File) => {
    setMsg(null);
    const grid = parseCsv(await f.text());
    const head = (grid[0] ?? []).map((h) => searchable(h));
    const iSku = head.findIndex((h) => h === "sku");
    const iNew = head.findIndex((h) => h.startsWith("medidas reales"));
    if (iSku < 0 || iNew < 0) return setMsg({ ok: false, text: "La planilla tiene que tener las columnas «SKU» y «Medidas reales (completar)». Descargala desde acá y completá esa columna." });
    const out: Row[] = [], unknown: string[] = [];
    for (const r of grid.slice(1)) {
      const sku = (r[iSku] ?? "").trim().toUpperCase(), dim = (r[iNew] ?? "").trim();
      if (!sku || !dim) continue;
      if (!bySku.has(sku)) { unknown.push(sku); continue; }
      out.push({ sku, dimensions: dim.slice(0, 300), approx: false });
    }
    if (!out.length) return setMsg({ ok: false, text: `No encontré medidas para cargar: la columna «Medidas reales (completar)» está vacía${unknown.length ? ` y hay ${unknown.length} SKU que no existen` : ""}.` });
    setPreview({ rows: out, unknown });
  };

  const save = (list: Row[], done: () => void) =>
    start(async () => {
      const r = await saveDimensions(list);
      if (!r.ok) return setMsg({ ok: false, text: r.error });
      done();
      setMsg({ ok: true, text: `${r.data?.saved ?? 0} producto${r.data?.saved === 1 ? "" : "s"} con medidas actualizadas.${r.data?.missing.length ? ` No se encontraron: ${r.data.missing.join(", ")}.` : ""}` });
      router.refresh();
    });

  const dirty = Object.values(edits).filter((e) => e.dimensions.trim());
  const set = (p: Product, patch: Partial<Row>) => setEdits((x) => ({ ...x, [p.sku]: { sku: p.sku, dimensions: x[p.sku]?.dimensions ?? p.dimensions, approx: x[p.sku]?.approx ?? !!p.dimensions_approx, ...patch } }));

  return (
    <>
      <div className="adm-h">
        <div>
          <h2>Medidas</h2>
          <p>
            {count.ok} confirmadas · <b style={{ color: "var(--warn)" }}>{count.aprox} aproximadas</b> (en la tienda dicen «a confirmar») · {count.sin ? <b style={{ color: "var(--bad)" }}>{count.sin} sin medidas{count.sinLive ? ` (${count.sinLive} publicados)` : ""}</b> : "ninguno sin medidas"}
          </p>
        </div>
      </div>
      {msg && <div className={`adm-msg ${msg.ok ? "ok" : "bad"}`} role="status">{msg.text}</div>}

      <div className="panel">
        <h3>Planilla para completar las medidas reales</h3>
        <ol className="hint" style={{ margin: "0 0 12px", paddingLeft: 18, lineHeight: 1.7 }}>
          <li>Descargá la planilla de la vista elegida (abre en Excel o Google Sheets).</li>
          <li>Completá la columna <b>«Medidas reales (completar)»</b>. Ej.: <span className="mono">Ø 27 cm · alto 2,5 cm</span> o <span className="mono">45 × 52 × 82 cm · asiento 46 cm</span>.</li>
          <li>Subila acá: se muestran los cambios para revisar y, al confirmar, esas medidas quedan como reales (dejan de decir «a confirmar»).</li>
        </ol>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button className="btn btn-ghost btn-sm" onClick={download} disabled={!rows.length}><Download />Descargar planilla ({rows.length})</button>
          <button className="btn btn-dark btn-sm" onClick={() => file.current?.click()} disabled={pending}><Upload />Subir planilla completada</button>
          <input ref={file} type="file" accept=".csv,text/csv" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) readFile(f); e.target.value = ""; }} />
        </div>
      </div>

      {preview && (
        <div className="panel" role="dialog" aria-label="Revisar medidas a importar">
          <h3>Revisá antes de guardar: {preview.rows.length} producto{preview.rows.length === 1 ? "" : "s"}</h3>
          {preview.unknown.length > 0 && <p className="hint">Se ignoran {preview.unknown.length} SKU que no existen: {preview.unknown.slice(0, 10).join(", ")}{preview.unknown.length > 10 ? "…" : ""}</p>}
          <div className="tbl-wrap" style={{ maxHeight: 360, overflow: "auto" }}>
            <table className="tbl">
              <thead><tr><th>SKU</th><th>Producto</th><th>Antes</th><th>Ahora (reales)</th></tr></thead>
              <tbody>{preview.rows.map((r) => { const p = bySku.get(r.sku)!; return <tr key={r.sku}><td className="mono">{r.sku}</td><td>{p.name}</td><td className="hint">{p.dimensions || "—"}{p.dimensions_approx ? " (aprox.)" : ""}</td><td><b>{r.dimensions}</b></td></tr>; })}</tbody>
            </table>
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
            <button className="btn btn-dark btn-sm" disabled={pending} onClick={() => save(preview.rows, () => setPreview(null))}><Check />Guardar {preview.rows.length} medidas</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setPreview(null)}><X />Cancelar</button>
          </div>
        </div>
      )}

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", margin: "16px 0 12px", alignItems: "center" }}>
        <div className="search" style={{ display: "flex", maxWidth: 340, flex: "1 1 220px" }}><Search aria-hidden /><input type="search" placeholder="Buscar por nombre, SKU o categoría" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar" /></div>
        <div className="seg" role="group" aria-label="Mostrar">
          <button aria-pressed={view === "aprox"} onClick={() => setView("aprox")}>Aproximadas ({count.aprox})</button>
          <button aria-pressed={view === "sin"} onClick={() => setView("sin")}>Sin medidas ({count.sin})</button>
          <button aria-pressed={view === "todas"} onClick={() => setView("todas")}>Todas ({products.length})</button>
        </div>
        <span style={{ flex: 1 }} />
        {dirty.length > 0 && <button className="btn btn-dark btn-sm" disabled={pending} onClick={() => save(dirty, () => setEdits({}))}><Check />Guardar {dirty.length} cambio{dirty.length === 1 ? "" : "s"}</button>}
      </div>

      <div className="tbl-wrap" aria-busy={pending}>
        <table className="tbl">
          <thead><tr><th>Producto</th><th>SKU</th><th>Categoría</th><th style={{ minWidth: 280 }}>Medidas</th><th>Aprox.</th></tr></thead>
          <tbody>
            {rows.slice(0, 400).map((p) => {
              const e = edits[p.sku];
              return (
                <tr key={p.id}>
                  <td><div className="pt"><span className="t"><ProductImage p={p} label={false} sizes="42px" /></span><Link href={`/admin/productos/${p.id}`}>{p.name}</Link></div></td>
                  <td className="mono">{p.sku}</td>
                  <td>{cat.get(p.category_id ?? "") ?? "—"}</td>
                  <td><input className={`input${!(e?.dimensions ?? p.dimensions).trim() ? " invalid" : ""}`} style={{ height: 36 }} value={e?.dimensions ?? p.dimensions} placeholder="Sin medidas" onChange={(ev) => set(p, { dimensions: ev.target.value, approx: false })} aria-label={`Medidas de ${p.name}`} /></td>
                  <td><input type="checkbox" checked={e?.approx ?? !!p.dimensions_approx} onChange={(ev) => set(p, { approx: ev.target.checked })} aria-label={`Medidas aproximadas: ${p.name}`} /></td>
                </tr>
              );
            })}
            {!rows.length && <tr><td colSpan={5} style={{ textAlign: "center", padding: 32, color: "var(--muted)" }}>{view === "aprox" ? "No quedan medidas aproximadas: todas están confirmadas." : view === "sin" ? "Todos los productos tienen medidas." : "No hay productos."}</td></tr>}
          </tbody>
        </table>
        {rows.length > 400 && <p className="hint" style={{ padding: 10 }}>Se muestran 400 de {rows.length}. Usá el buscador o la planilla para el resto.</p>}
      </div>
    </>
  );
}
