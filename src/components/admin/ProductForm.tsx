"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Archive, ArrowLeft, Check, ClipboardList, ExternalLink, Loader2, Trash2 } from "lucide-react";
import { deleteProduct, saveProduct, updateProductFlags, type ProductInputT } from "@/app/admin/actions";
import { AVAILABILITY, TAGS, slugify } from "@/lib/format";
import type { Category, Product } from "@/lib/types";
import { ImageUploader } from "./ImageUploader";
import { subnavOfProduct } from "@/lib/subnav";
import { ALL_FIELDS, hasSourcing } from "@/lib/sourcing";
import { NO_DIMS_MSG, hasDims } from "@/lib/dims";

const num = (s: string) => (s.trim() === "" ? null : Number(s.replace(/\./g, "").replace(",", ".")));

export function ProductForm({ product, categories, filled = 0 }: { product: Product | null; categories: Category[]; filled?: number }) {
  const router = useRouter();
  const p = product;
  const [f, setF] = useState({
    name: p?.name ?? "", sku: p?.sku ?? "", slug: p?.slug ?? "", category_id: p?.category_id ?? categories.find((c) => !c.is_offers)?.id ?? "",
    description: p?.description ?? "", materials: p?.materials ?? "", dimensions: p?.dimensions ?? "", dimensions_approx: p?.dimensions_approx ?? false, variants: (p?.variants ?? []).join(", "),
    price: p?.price != null ? String(p.price) : "", old_price: p?.old_price != null ? String(p.old_price) : "",
    price_visible: p?.price_visible ?? true, availability: p?.availability ?? "disponible", stock: p?.stock != null ? String(p.stock) : "",
    tag: p?.tag ?? "", featured: p?.featured ?? false, visible: p?.visible ?? true, images: p?.images ?? [],
    model_url: p?.model_url ?? "", chair_tags: (p?.chair_tags ?? []) as string[],
  });
  const [err, setErr] = useState<{ text: string; field?: string } | null>(null);
  const [ok, setOk] = useState("");
  const [confirmDel, setConfirmDel] = useState(false);
  const [pending, start] = useTransition();
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => { setF((x) => ({ ...x, [k]: v })); setOk(""); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    const price = num(f.price), old = num(f.old_price), stock = num(f.stock);
    if (Number.isNaN(price)) return setErr({ text: "El precio tiene que ser un número.", field: "price" });
    if (f.visible && !hasDims({ dimensions: f.dimensions }) && !p?.staged) return setErr({ text: NO_DIMS_MSG, field: "dimensions" });
    if (Number.isNaN(stock) || (stock != null && !Number.isInteger(stock))) return setErr({ text: "El stock tiene que ser un número entero.", field: "stock" });
    const input: ProductInputT = {
      id: p?.id, name: f.name, sku: f.sku, slug: f.slug || undefined, category_id: f.category_id, description: f.description, materials: f.materials,
      dimensions: f.dimensions, dimensions_approx: f.dimensions_approx, variants: f.variants.split(",").map((s) => s.trim()).filter(Boolean), price, old_price: Number.isNaN(old) ? null : old,
      price_visible: f.price_visible, availability: f.availability, stock, tag: f.tag, featured: f.featured, visible: f.visible, images: f.images,
      model_url: f.model_url.trim() || null, chair_tags: f.chair_tags as ProductInputT["chair_tags"],
    };
    start(async () => {
      const r = await saveProduct(input);
      if (!r.ok) return setErr({ text: r.error, field: r.field });
      setOk(p ? "Cambios guardados. Ya se ven en la tienda." : "Producto creado.");
      if (!p && r.data) router.replace(`/admin/productos/${r.data.id}`);
      else router.refresh();
    });
  };

  const fieldErr = (k: string) => (err?.field === k ? <span className="err">{err.text}</span> : null);
  const inputCls = (k: string) => `input${err?.field === k ? " invalid" : ""}`;

  return (
    <form onSubmit={submit} noValidate>
      <div className="adm-h">
        <div>
          <Link href="/admin/productos" className="link-btn" style={{ fontSize: 13, display: "inline-flex", gap: 4, alignItems: "center" }}><ArrowLeft style={{ width: 14 }} />Productos</Link>
          <h2 style={{ marginTop: 6 }}>{p ? p.name : "Nuevo producto"}</h2>
        </div>
        {p && p.visible && !p.archived && <Link className="btn btn-ghost btn-sm" href={`/producto/${p.slug}`} target="_blank"><ExternalLink />Ver en la tienda</Link>}
      </div>
      {err && !err.field && <div className="adm-msg bad" role="alert">{err.text}</div>}
      {ok && <div className="adm-msg ok" role="status">{ok}</div>}

      <div className="panel">
        <h3>Datos principales</h3>
        <div className="form-grid">
          <div className="field full"><label htmlFor="pf-name">Nombre *</label><input className={inputCls("name")} id="pf-name" value={f.name} onChange={(e) => set("name", e.target.value)} />{fieldErr("name")}</div>
          <div className="field"><label htmlFor="pf-sku">Código SKU *</label><input className={`${inputCls("sku")} mono`} id="pf-sku" value={f.sku} onChange={(e) => set("sku", e.target.value.toUpperCase())} placeholder="Ej: V001" />{fieldErr("sku")}</div>
          <div className="field"><label htmlFor="pf-cat">Categoría *</label><select className={inputCls("category_id")} id="pf-cat" value={f.category_id} onChange={(e) => set("category_id", e.target.value)}>{categories.filter((c) => !c.is_offers).map((c) => <option key={c.id} value={c.id}>{c.name}{c.active ? "" : " (inactiva)"}</option>)}</select>{fieldErr("category_id")}</div>
          <div className="field full"><label htmlFor="pf-desc">Descripción</label><textarea className="input" id="pf-desc" rows={4} value={f.description} onChange={(e) => set("description", e.target.value)} /><span className="hint">La primera oración se usa como descripción corta en las tarjetas.</span></div>
          <div className="field"><label htmlFor="pf-mat">Materiales</label><input className="input" id="pf-mat" value={f.materials} onChange={(e) => set("materials", e.target.value)} /></div>
          <div className="field">
            <label htmlFor="pf-dim">Medidas *</label>
            <input className={inputCls("dimensions")} id="pf-dim" value={f.dimensions} onChange={(e) => set("dimensions", e.target.value)} placeholder="Ej: Ø 27 cm · alto 2,5 cm — o 45 × 52 × 82 cm" aria-describedby="pf-dim-h" />
            {fieldErr("dimensions")}
            <span className="hint" id="pf-dim-h">Obligatorias para publicar. Separá cada dato con « · ».</span>
            <label className="check" style={{ marginTop: 6 }}><input type="checkbox" checked={f.dimensions_approx} onChange={(e) => set("dimensions_approx", e.target.checked)} />Medidas aproximadas (en la ficha se muestran «a confirmar»)</label>
          </div>
          <div className="field full"><label htmlFor="pf-var">Colores o variantes</label><input className="input" id="pf-var" value={f.variants} onChange={(e) => set("variants", e.target.value)} placeholder="Ej: Blanco, Gris, Negro" /><span className="hint">Separadas por coma.</span></div>
        </div>
      </div>

      {(() => {
        // Tipos (tarjetas de Sillas o Vajilla): los que salen de la descripción vienen marcados; se pueden sumar otros a mano
        const cat = categories.find((c) => c.id === f.category_id);
        const draft = { sku: f.sku, name: f.name, description: f.description, materials: f.materials, chair_tags: [] } as unknown as Product;
        const nav = subnavOfProduct(draft, cat?.slug);
        if (!nav) return null;
        const auto = nav.typesOf(draft, cat?.slug);
        const what = cat?.name ?? "Sillas";
        return (
          <div className="panel">
            <h3>Subcategorías de {what.toLowerCase()}</h3>
            <p className="hint" style={{ margin: "0 0 10px" }}>Definen en qué tarjetas de la sección {what} aparece. Un producto puede estar en varias.</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 18px" }}>
              {nav.types.map((t) => {
                const isAuto = auto.has(t.key);
                return (
                  <label key={t.key} className="check" title={isAuto ? "Lo indica la descripción del producto" : undefined}>
                    <input type="checkbox" checked={isAuto || f.chair_tags.includes(t.key)} disabled={isAuto} onChange={(e) => set("chair_tags", e.target.checked ? [...f.chair_tags, t.key] : f.chair_tags.filter((x) => x !== t.key))} />
                    {t.label}{isAuto && <span className="hint"> (por la descripción)</span>}
                  </label>
                );
              })}
            </div>
          </div>
        );
      })()}

      <div className="panel">
        <ImageUploader value={f.images} onChange={(v) => set("images", v)} folder="products" />
        {!f.images.length && <p className="hint" style={{ marginTop: 8 }}>Mientras no tenga fotos, la tienda muestra un dibujo ilustrativo.</p>}
        <div className="field" style={{ marginTop: 16 }}>
          <label htmlFor="pf-3d">Modelo 3D (opcional)</label>
          <input className={`${inputCls("model_url")} mono`} id="pf-3d" value={f.model_url} onChange={(e) => set("model_url", e.target.value)} placeholder="/modelos/CUB-27.glb" />
          {fieldErr("model_url")}
          <span className="hint">Archivo .glb o .gltf. Si está cargado, la ficha muestra el selector «Foto / Ver en 3D»; si no, solo la foto.</span>
        </div>
      </div>

      <div className="panel">
        <h3>Precio, estado y etiquetas</h3>
        <div className="form-grid">
          <div className="field"><label htmlFor="pf-price">Precio (ARS)</label><input className={inputCls("price")} id="pf-price" inputMode="decimal" value={f.price} onChange={(e) => set("price", e.target.value)} placeholder="Opcional" />{fieldErr("price")}</div>
          <div className="field"><label htmlFor="pf-old">Precio anterior (ofertas)</label><input className="input" id="pf-old" inputMode="decimal" value={f.old_price} onChange={(e) => set("old_price", e.target.value)} placeholder="Opcional" /></div>
          <div className="field"><label htmlFor="pf-av">Disponibilidad</label><select className="input" id="pf-av" value={f.availability} onChange={(e) => set("availability", e.target.value as typeof f.availability)}>{Object.entries(AVAILABILITY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          <div className="field"><label htmlFor="pf-stock">Stock (opcional)</label><input className={inputCls("stock")} id="pf-stock" inputMode="numeric" value={f.stock} onChange={(e) => set("stock", e.target.value)} />{fieldErr("stock")}</div>
          <div className="field"><label htmlFor="pf-tag">Etiqueta</label><select className="input" id="pf-tag" value={f.tag} onChange={(e) => set("tag", e.target.value as typeof f.tag)}>{Object.entries(TAGS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          <div className="field"><label htmlFor="pf-slug">Dirección en la web</label><input className={inputCls("slug")} id="pf-slug" value={f.slug} onChange={(e) => set("slug", slugify(e.target.value))} placeholder={slugify(f.name) || "se-arma-con-el-nombre"} />{fieldErr("slug")}<span className="hint">/producto/{f.slug || slugify(f.name) || "…"}</span></div>
        </div>
        <div style={{ marginTop: 10 }}>
          <div className="row-inline"><span>Visible en la tienda</span><label className="switch"><input type="checkbox" checked={f.visible} onChange={(e) => set("visible", e.target.checked)} /><span /></label></div>
          <div className="row-inline"><span>Destacado en la portada</span><label className="switch"><input type="checkbox" checked={f.featured} onChange={(e) => set("featured", e.target.checked)} /><span /></label></div>
          <div className="row-inline"><div><span>Mostrar el precio de este producto</span><p className="hint">Solo se ve si además está activado “Mostrar precios” en Configuración.</p></div><label className="switch"><input type="checkbox" checked={f.price_visible} onChange={(e) => set("price_visible", e.target.checked)} /><span /></label></div>
        </div>
      </div>

      <div className="panel">
        <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}><ClipboardList aria-hidden style={{ width: 18 }} />Contracara (datos internos)</h3>
        {p ? (
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <span className={`pill ${hasSourcing(filled) ? "ok" : "bad"}`}>{hasSourcing(filled) ? `${filled} de ${ALL_FIELDS.length} datos cargados` : "Sin contracara"}</span>
            <span className="hint" style={{ flex: "1 1 260px" }}>Proveedor, costo, pedido mínimo, embalaje e importación. No se muestra en la tienda.</span>
            <Link className="btn btn-ghost btn-sm" href={`/admin/contracara?q=${encodeURIComponent(p.sku)}`}>{hasSourcing(filled) ? "Ver contracara" : "Completar contracara"}</Link>
          </div>
        ) : (
          <p className="hint" style={{ margin: 0 }}>Al crear el producto se le arma una contracara vacía. Después completala desde Contracara (proveedor, costo, pedido mínimo, importación).</p>
        )}
      </div>

      {p && (
        <div className="panel">
          <h3>Archivar o eliminar</h3>
          <p className="hint" style={{ marginBottom: 10 }}>Archivar lo saca de la tienda pero lo conserva para reactivarlo después. Eliminar lo borra para siempre, con sus fotos.</p>
          {!confirmDel ? (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => start(async () => { const r = await updateProductFlags(p.id, { archived: !p.archived, visible: p.archived }); if (r.ok) router.push("/admin/productos"); else setErr({ text: r.error }); })}><Archive />{p.archived ? "Desarchivar" : "Archivar"}</button>
              <button type="button" className="btn btn-ghost btn-sm" style={{ color: "var(--bad)" }} onClick={() => setConfirmDel(true)}><Trash2 />Eliminar</button>
            </div>
          ) : (
            <div className="confirm">
              <span>¿Eliminar <b>{p.name}</b> para siempre? Esta acción no se puede deshacer.</span>
              <div>
                <button type="button" className="btn btn-sm" style={{ background: "var(--bad)", color: "var(--surface)" }} disabled={pending} onClick={() => start(async () => { const r = await deleteProduct(p.id); if (r.ok) router.push("/admin/productos"); else setErr({ text: r.error }); })}>Eliminar</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmDel(false)}>Cancelar</button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="sticky-save">
        {err?.field && <span className="err" style={{ marginRight: "auto" }}>Revisá los campos marcados.</span>}
        <Link className="btn btn-ghost" href="/admin/productos">Cancelar</Link>
        <button className="btn btn-dark" type="submit" disabled={pending}>{pending ? <Loader2 className="spin" /> : <Check />}{p ? "Guardar cambios" : "Crear producto"}</button>
      </div>
    </form>
  );
}
