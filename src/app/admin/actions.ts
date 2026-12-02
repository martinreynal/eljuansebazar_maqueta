"use server";

import { NO_DIMS_MSG, hasDims } from "@/lib/dims";
import type { SourcingRow } from "@/lib/sourcing";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { serverClient } from "@/lib/supabase/server";

export type Result<T = undefined> = { ok: true; data?: T } | { ok: false; error: string; field?: string };

/** Invalida la tienda, el sitemap y el PDF para que los cambios se vean enseguida. */
function refresh() {
  revalidatePath("/", "layout");
  revalidatePath("/catalogo.pdf");
  revalidatePath("/sitemap.xml");
}

function fail(e: unknown): Result<never> {
  const err = e as { message?: string; code?: string; details?: string };
  if (err?.code === "23505") {
    if (/sku/.test(err.message ?? "") || /sku/.test(err.details ?? "")) return { ok: false, error: "Ya existe otro producto con este código SKU.", field: "sku" };
    if (/slug/.test(err.message ?? "") || /slug/.test(err.details ?? "")) return { ok: false, error: "Ya existe otro elemento con esa dirección (slug). Cambiá el nombre o el slug.", field: "slug" };
    return { ok: false, error: "Ya existe un registro con esos datos." };
  }
  if (err?.code === "23514") return { ok: false, error: "Algún dato no tiene el formato correcto. Revisá el formulario." };
  return { ok: false, error: err?.message || "No se pudo guardar. Probá de nuevo." };
}

function zodFail(e: z.ZodError): Result<never> {
  const i = e.issues[0];
  return { ok: false, error: i?.message ?? "Datos inválidos", field: i?.path?.[0]?.toString() };
}

type Sb = Awaited<ReturnType<typeof requireAdmin>>;
const media = (sb: Sb) => sb.storage.from("media");

/** Historial (panel · Textos): anota un cambio hecho desde el panel. Si falla, no frena la acción. */
async function logChange(sb: Sb, area: string, title: string, detail = "", ref = "") {
  try {
    const { data: { user } } = await sb.auth.getUser();
    await sb.from("change_log").insert({ source: "panel", author: user?.email ?? "", area, title: title.slice(0, 300), detail: detail.slice(0, 2000), ref: ref.slice(0, 200) });
  } catch { /* el historial es secundario */ }
}
async function productLabel(sb: Sb, id: string): Promise<{ name: string; sku: string }> {
  const { data } = await sb.from("products").select("name, sku").eq("id", id).maybeSingle();
  return { name: (data?.name as string) ?? "Producto", sku: (data?.sku as string) ?? "" };
}
async function categoryName(sb: Sb, id: string | null | undefined): Promise<string> {
  if (!id) return "sin categoría";
  const { data } = await sb.from("categories").select("name").eq("id", id).maybeSingle();
  return (data?.name as string) ?? "otra categoría";
}
/** Solo se borran del almacenamiento las fotos subidas desde el panel (no las del catálogo incluido en la web). */
const uploaded = (paths: string[]) => paths.filter((p) => !p.startsWith("/"));

// ---------------------------------------------------------------- productos

const ProductInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(3, "El nombre necesita al menos 3 letras.").max(120),
  sku: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{2,20}$/, "El SKU lleva entre 2 y 20 letras, números o guiones."),
  slug: z.string().trim().optional(),
  category_id: z.string().uuid("Elegí una categoría."),
  description: z.string().trim().max(3000).default(""),
  materials: z.string().trim().max(300).default(""),
  dimensions: z.string().trim().max(300).default(""),
  dimensions_approx: z.boolean().default(false),
  variants: z.array(z.string().trim().min(1).max(60)).max(30).default([]),
  price: z.number().nonnegative("El precio no puede ser negativo.").nullable(),
  old_price: z.number().nonnegative().nullable(),
  price_visible: z.boolean(),
  availability: z.enum(["disponible", "consultar", "sin_stock", "discontinuado"]),
  stock: z.number().int().nonnegative("El stock tiene que ser 0 o más.").nullable(),
  tag: z.enum(["", "nuevo", "oferta", "destacado"]),
  featured: z.boolean(),
  visible: z.boolean(),
  images: z.array(z.string().regex(/^(products\/[\w.-]+|\/catalogo\/[\w.-]+)$/)).max(10),
  chair_tags: z.array(z.string().regex(/^[a-z0-9-]{2,40}$/)).max(30).default([]),
  model_url: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    z.string().trim().regex(/^(\/modelos\/[\w.-]+\.(glb|gltf)|models\/[\w.-]+\.(glb|gltf))$/, "El modelo 3D tiene que ser un archivo .glb o .gltf en /modelos/ o en la carpeta models del almacenamiento.").nullable(),
  ).default(null),
});
export type ProductInputT = z.input<typeof ProductInput>;

export async function saveProduct(input: ProductInputT): Promise<Result<{ id: string; slug: string }>> {
  const parsed = ProductInput.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  try {
    const sb = await requireAdmin();
    const { id, ...v } = parsed.data;
    const slug = slugify(v.slug || v.name);
    if (!slug) return { ok: false, error: "No se pudo armar la dirección del producto. Revisá el nombre.", field: "name" };
    const row = { ...v, slug, archived: false, dimensions_approx: v.dimensions ? v.dimensions_approx : false };
    // Ningún producto puede verse en la tienda sin medidas (los de Nuevas incorporaciones se controlan al aprobar)
    if (v.visible && !v.dimensions) {
      const staged = id ? !!(await sb.from("products").select("staged").eq("id", id).single()).data?.staged : false;
      if (!staged) return { ok: false, error: NO_DIMS_MSG, field: "dimensions" };
    }
    let removed: string[] = [];
    if (id) {
      const { data: prev } = await sb.from("products").select("images").eq("id", id).single();
      removed = ((prev?.images as string[]) ?? []).filter((x) => !v.images.includes(x));
      const { error } = await sb.from("products").update(row).eq("id", id);
      if (error) return fail(error);
    }
    const res = id
      ? { data: { id }, error: null }
      : await sb.from("products").insert(row).select("id").single();
    if (res.error) return fail(res.error);
    if (uploaded(removed).length) await media(sb).remove(uploaded(removed));
    await logChange(sb, "Productos", id ? `Producto editado: ${v.name}` : `Producto nuevo: ${v.name}`, `Categoría: ${await categoryName(sb, v.category_id)} · ${v.images.length} foto${v.images.length === 1 ? "" : "s"} · ${v.visible ? "visible" : "oculto"}`, v.sku);
    refresh();
    return { ok: true, data: { id: res.data!.id as string, slug } };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------- medidas

const DimItem = z.object({
  sku: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{2,20}$/),
  dimensions: z.string().trim().min(1, "Las medidas no pueden quedar vacías.").max(300),
  approx: z.boolean(),
});

/** Carga de medidas en lote (planilla o edición rápida). Solo toca medidas: nada más del producto cambia. */
export async function saveDimensions(items: z.input<typeof DimItem>[]): Promise<Result<{ saved: number; missing: string[] }>> {
  const parsed = z.array(DimItem).min(1).max(2000).safeParse(items);
  if (!parsed.success) return zodFail(parsed.error);
  try {
    const sb = await requireAdmin();
    let saved = 0;
    const missing: string[] = [];
    for (const it of parsed.data) {
      const { data, error } = await sb.from("products").update({ dimensions: it.dimensions, dimensions_approx: it.approx }).eq("sku", it.sku).select("id");
      if (error) return fail(error);
      if (data?.length) saved++; else missing.push(it.sku);
    }
    const conf = parsed.data.filter((x) => !x.approx).length;
    await logChange(sb, "Productos", `Medidas actualizadas: ${saved} producto${saved === 1 ? "" : "s"}`, `${conf} confirmadas como reales · ${parsed.data.length - conf} aproximadas${missing.length ? ` · SKU no encontrados: ${missing.slice(0, 20).join(", ")}` : ""}`);
    refresh();
    return { ok: true, data: { saved, missing } };
  } catch (e) {
    return fail(e);
  }
}

const Flags = z.object({
  visible: z.boolean().optional(),
  featured: z.boolean().optional(),
  archived: z.boolean().optional(),
  availability: z.enum(["disponible", "consultar", "sin_stock", "discontinuado"]).optional(),
  stock: z.number().int().nonnegative().nullable().optional(),
  category_id: z.string().uuid().nullable().optional(),
  staged: z.boolean().optional(),
  archive_bin: z.enum(["archivados", "rearchivados"]).optional(),
});

export async function updateProductFlags(id: string, patch: z.input<typeof Flags>): Promise<Result> {
  const parsed = Flags.safeParse(patch);
  if (!parsed.success || !z.string().uuid().safeParse(id).success) return { ok: false, error: "Datos inválidos." };
  try {
    const sb = await requireAdmin();
    const d = parsed.data;
    if (d.visible === true || d.archived === false || d.staged === false) {
      const { data: prev } = await sb.from("products").select("dimensions, visible, archived, staged").eq("id", id).single();
      const end = { ...prev, ...d };
      if (prev && end.visible && !end.archived && !end.staged && !hasDims(prev as { dimensions: string })) return { ok: false, error: "Este producto no tiene medidas. Cargalas desde su ficha antes de mostrarlo en la tienda." };
    }
    const row = { ...d, ...(d.archived === false ? { archive_bin: null } : d.archived ? { archive_bin: d.archive_bin ?? "archivados" } : {}) };
    const { error } = await sb.from("products").update(row).eq("id", id);
    if (error) return fail(error);
    const pl = await productLabel(sb, id), parts: string[] = [];
    if (d.visible !== undefined) parts.push(d.visible ? "ahora visible" : "ahora oculto");
    if (d.featured !== undefined) parts.push(d.featured ? "marcado como destacado" : "sin destacar");
    if (d.archived !== undefined) parts.push(d.archived ? `archivado en ${row.archive_bin === "rearchivados" ? "Rearchivados" : "Archivados"}` : "recuperado del archivo");
    else if (d.archive_bin) parts.push(`movido a ${d.archive_bin === "rearchivados" ? "Rearchivados" : "Archivados"}`);
    if (d.availability !== undefined) parts.push(`disponibilidad: ${d.availability.replace("_", " ")}`);
    if (d.stock !== undefined) parts.push(`stock: ${d.stock ?? "sin dato"}`);
    if (d.category_id !== undefined) parts.push(`movido a ${await categoryName(sb, d.category_id)}`);
    if (d.staged !== undefined) parts.push(d.staged ? "vuelve a Nuevas incorporaciones" : "sale de Nuevas incorporaciones");
    await logChange(sb, d.category_id !== undefined ? "Categorías" : "Productos", `${pl.name}: ${parts.join(", ") || "cambio rápido"}`, "", pl.sku);
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Nuevas incorporaciones: aprueba (publica) o descarta (archiva) varios productos a la vez. */
export async function reviewNewProducts(input: { approve: { id: string; category_id: string }[]; discard: string[] }): Promise<Result> {
  const uuid = z.string().uuid();
  if (![...input.approve.map((a) => a.id), ...input.approve.map((a) => a.category_id), ...input.discard].every((x) => uuid.safeParse(x).success)) return { ok: false, error: "Datos inválidos." };
  try {
    const sb = await requireAdmin();
    if (input.approve.length) {
      const { data } = await sb.from("products").select("name, dimensions").in("id", input.approve.map((a) => a.id));
      const miss = (data ?? []).filter((p) => !hasDims(p as { dimensions: string })).map((p) => p.name as string);
      if (miss.length) return { ok: false, error: `No se puede publicar sin medidas: ${miss.slice(0, 5).join(", ")}${miss.length > 5 ? ` y ${miss.length - 5} más` : ""}. Cargalas desde la ficha del producto.` };
    }
    for (const a of input.approve) {
      const { error } = await sb.from("products").update({ staged: false, visible: true, archived: false, category_id: a.category_id }).eq("id", a.id);
      if (error) return fail(error);
    }
    if (input.discard.length) {
      const { error } = await sb.from("products").update({ staged: false, visible: false, archived: true, archive_bin: "archivados" }).in("id", input.discard);
      if (error) return fail(error);
    }
    const n = input.approve.length, m = input.discard.length;
    await logChange(sb, "Productos", `Nuevas incorporaciones: ${n} aprobado${n === 1 ? "" : "s"}${m ? ` y ${m} descartado${m === 1 ? "" : "s"}` : ""}`);
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteProduct(id: string): Promise<Result> {
  if (!z.string().uuid().safeParse(id).success) return { ok: false, error: "Datos inválidos." };
  try {
    const sb = await requireAdmin();
    const { data } = await sb.from("products").select("images").eq("id", id).single();
    const pl = await productLabel(sb, id);
    const { error } = await sb.from("products").delete().eq("id", id);
    if (error) return fail(error);
    await logChange(sb, "Productos", `Producto eliminado definitivamente: ${pl.name}`, "", pl.sku);
    const imgs = uploaded((data?.images as string[]) ?? []);
    if (imgs.length) await media(sb).remove(imgs);
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------- categorías

const CategoryInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "El nombre necesita al menos 2 letras.").max(60),
  active: z.boolean(),
  image_path: z.string().regex(/^categories\/[\w.-]+$/).nullable(),
  grupo: z.enum(["bazar", "mobiliario"]).nullable().optional(),
});

export async function saveCategory(input: z.input<typeof CategoryInput>): Promise<Result<{ id: string }>> {
  const parsed = CategoryInput.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  try {
    const sb = await requireAdmin();
    const { id, ...v } = parsed.data;
    if (id) {
      const { data: prev } = await sb.from("categories").select("image_path, is_offers, name").eq("id", id).single();
      // El slug (dirección de la categoría) solo cambia si cambia el nombre
      const patch = prev?.is_offers ? { ...v, grupo: null } : prev?.name === v.name ? v : { ...v, slug: slugify(v.name) };
      const { error } = await sb.from("categories").update(patch).eq("id", id);
      if (error) return fail(error);
      if (prev?.image_path && prev.image_path !== v.image_path) await media(sb).remove([prev.image_path]);
      const what = [prev?.name !== v.name ? `nombre: ${prev?.name} → ${v.name}` : "", prev?.image_path !== v.image_path ? "foto de portada nueva" : "", `${v.active ? "activa" : "desactivada"}`].filter(Boolean).join(" · ");
      await logChange(sb, "Categorías", `Categoría editada: ${v.name}`, what);
      refresh();
      return { ok: true, data: { id } };
    }
    const { count } = await sb.from("categories").select("id", { count: "exact", head: true });
    const { data, error } = await sb.from("categories").insert({ ...v, slug: slugify(v.name), position: count ?? 0 }).select("id").single();
    if (error) return fail(error);
    await logChange(sb, "Categorías", `Categoría nueva: ${v.name}`);
    refresh();
    return { ok: true, data: { id: data.id as string } };
  } catch (e) {
    return fail(e);
  }
}

export async function reorderCategories(ids: string[]): Promise<Result> {
  try {
    const sb = await requireAdmin();
    for (const [i, id] of ids.entries()) {
      const { error } = await sb.from("categories").update({ position: i }).eq("id", id);
      if (error) return fail(error);
    }
    await logChange(sb, "Categorías", "Se cambió el orden de las categorías");
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteCategory(id: string): Promise<Result> {
  try {
    const sb = await requireAdmin();
    const { count } = await sb.from("products").select("id", { count: "exact", head: true }).eq("category_id", id);
    if (count) return { ok: false, error: `La categoría tiene ${count} producto${count === 1 ? "" : "s"}. Movelos a otra categoría antes de eliminarla.` };
    const { data } = await sb.from("categories").select("image_path, is_offers").eq("id", id).single();
    if (data?.is_offers) return { ok: false, error: "La categoría de ofertas no se puede eliminar. Podés desactivarla." };
    const cname = await categoryName(sb, id);
    const { error } = await sb.from("categories").delete().eq("id", id);
    if (error) return fail(error);
    await logChange(sb, "Categorías", `Categoría eliminada: ${cname}`);
    if (data?.image_path) await media(sb).remove([data.image_path]);
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------- diseño, FAQ y trabajos

const DesignInput = z.object({
  notice: z.string().trim().max(160),
  heroEyebrow: z.string().trim().max(60),
  heroTitle: z.string().trim().min(3, "El título del banner no puede quedar vacío.").max(120),
  heroText: z.string().trim().max(400),
  heroCta: z.string().trim().min(2).max(40),
  heroProducts: z.array(z.string()).max(3),
  promoTitle: z.string().trim().max(80),
  promoText: z.string().trim().max(300),
  waTitle: z.string().trim().max(80),
  waText: z.string().trim().max(300),
  customEyebrow: z.string().trim().max(60),
  customTitle: z.string().trim().max(120),
  customText: z.string().trim().max(400),
});

export async function saveDesign(input: z.input<typeof DesignInput>): Promise<Result> {
  const parsed = DesignInput.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  try {
    const sb = await requireAdmin();
    const { error } = await sb.from("settings").update({ design: parsed.data }).eq("id", 1);
    if (error) return fail(error);
    await logChange(sb, "Diseño", "Se guardaron los textos de Diseño y textos (portada, promoción, WhatsApp y personalizados)");
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

const FaqList = z.array(z.object({
  id: z.string().uuid().optional(),
  question: z.string().trim().min(3, "Cada pregunta necesita texto.").max(200),
  answer: z.string().trim().min(3, "Cada respuesta necesita texto.").max(2000),
})).max(40);

export async function saveFaqs(input: z.input<typeof FaqList>): Promise<Result> {
  const parsed = FaqList.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  try {
    const sb = await requireAdmin();
    const keep = parsed.data.filter((f) => f.id).map((f) => f.id!) ;
    const del = keep.length
      ? await sb.from("faqs").delete().not("id", "in", `(${keep.join(",")})`)
      : await sb.from("faqs").delete().not("id", "is", null);
    if (del.error) return fail(del.error);
    for (const [i, f] of parsed.data.entries()) {
      const r = f.id
        ? await sb.from("faqs").update({ question: f.question, answer: f.answer, position: i }).eq("id", f.id)
        : await sb.from("faqs").insert({ question: f.question, answer: f.answer, position: i });
      if (r.error) return fail(r.error);
    }
    await logChange(sb, "Nosotros", `Se guardaron las preguntas frecuentes (${parsed.data.length})`);
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

const WorkList = z.array(z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(2, "Cada trabajo necesita un nombre (la marca o el cliente).").max(80),
  technique: z.string().trim().max(60),
  quantity: z.string().trim().max(30),
  image_path: z.string().regex(/^(works\/[\w.-]+|\/catalogo\/[\w.\/-]+)$/).nullable(),
})).max(12);

export async function saveCustomWorks(input: z.input<typeof WorkList>): Promise<Result> {
  const parsed = WorkList.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  try {
    const sb = await requireAdmin();
    const { data: prev } = await sb.from("custom_works").select("id, image_path");
    const keep = new Set(parsed.data.filter((w) => w.id).map((w) => w.id));
    const usedImgs = new Set(parsed.data.map((w) => w.image_path).filter(Boolean));
    const orphan = (prev ?? []).map((w) => w.image_path as string | null).filter((p): p is string => !!p && !p.startsWith("/") && !usedImgs.has(p));
    const gone = (prev ?? []).filter((w) => !keep.has(w.id as string)).map((w) => w.id as string);
    if (gone.length) {
      const { error } = await sb.from("custom_works").delete().in("id", gone);
      if (error) return fail(error);
    }
    for (const [i, w] of parsed.data.entries()) {
      const row = { title: w.title, technique: w.technique, quantity: w.quantity, image_path: w.image_path, position: i };
      const r = w.id ? await sb.from("custom_works").update(row).eq("id", w.id) : await sb.from("custom_works").insert(row);
      if (r.error) return fail(r.error);
    }
    if (orphan.length) await media(sb).remove(orphan);
    await logChange(sb, "Personalizados", `Se guardaron los trabajos de personalizados (${parsed.data.length})`);
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------- configuración

const SettingsInput = z.object({
  business_name: z.string().trim().min(2, "Escribí el nombre del negocio.").max(80),
  tagline: z.string().trim().max(60),
  whatsapp: z.string().transform((s) => s.replace(/\D/g, "")).pipe(z.string().regex(/^\d{10,15}$/, "El WhatsApp lleva entre 10 y 15 dígitos con código de país. Ej: 5491126763257")),
  hours: z.string().trim().max(120),
  instagram: z.string().trim().max(80),
  facebook: z.string().trim().max(80),
  site_url: z.string().trim().max(200).refine((s) => !s || /^https?:\/\/[^\s/]+\.[^\s]+$/.test(s), "La dirección del sitio tiene que empezar con https://"),
  show_prices: z.boolean(),
});

export async function saveSettings(input: z.input<typeof SettingsInput>): Promise<Result> {
  const parsed = SettingsInput.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  try {
    const sb = await requireAdmin();
    const { error } = await sb.from("settings").update({ ...parsed.data, site_url: parsed.data.site_url.replace(/\/$/, "") }).eq("id", 1);
    if (error) return fail(error);
    await logChange(sb, "Configuración", "Se guardó la configuración general", `WhatsApp, horarios, redes y dirección del sitio`);
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------- sesión

export async function signOut() {
  const sb = await serverClient();
  await sb.auth.signOut();
  redirect("/admin/login");
}

// ---------------------------------------------------------------- imágenes (Google Lens)

export type LensMatch = { title: string; source: string; link: string; image: string; thumbnail: string; width: number | null; height: number | null };
export type LensResult = { matches: LensMatch[]; lensUrl: string; imageUrl: string };

/** URL pública de la imagen principal de un producto (la que Google Lens tiene que poder abrir). */
async function publicImageUrl(path: string): Promise<string> {
  const { mediaUrl, siteUrl } = await import("@/lib/env");
  const url = mediaUrl(path)!;
  if (!url.startsWith("/")) return url;
  // La dirección desde la que se está usando el panel (es pública); si no se conoce, la del sitio
  const { headers } = await import("next/headers");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const origin = host && !host.startsWith("localhost") ? `https://${host}` : siteUrl();
  return origin + url;
}

/**
 * Busca la imagen principal del producto en Google Lens (vía SerpApi) y devuelve
 * las coincidencias visuales ordenadas: primero las de mayor resolución.
 * Sin SERPAPI_KEY devuelve el enlace para abrir Lens a mano (error "no-key").
 */
export async function lensSearch(productId: string): Promise<Result<LensResult> & { code?: string; lensUrl?: string }> {
  if (!z.string().uuid().safeParse(productId).success) return { ok: false, error: "Datos inválidos." };
  try {
    const sb = await requireAdmin();
    const { data, error } = await sb.from("products").select("images").eq("id", productId).single();
    if (error) return fail(error);
    const path = (data?.images as string[] | null)?.[0];
    if (!path) return { ok: false, error: "Este producto no tiene imagen." };
    const imageUrl = await publicImageUrl(path);
    const lensUrl = `https://lens.google.com/uploadbyurl?url=${encodeURIComponent(imageUrl)}`;
    const key = process.env.SERPAPI_KEY;
    if (!key) return { ok: false, code: "no-key", lensUrl, error: "Falta configurar la clave de búsqueda (SERPAPI_KEY)." };
    const q = new URLSearchParams({ engine: "google_lens", type: "visual_matches", url: imageUrl, hl: "es", country: "ar", api_key: key });
    const r = await fetch(`https://serpapi.com/search.json?${q}`, { cache: "no-store", signal: AbortSignal.timeout(45000) });
    const j = (await r.json().catch(() => ({}))) as { error?: string; visual_matches?: Record<string, unknown>[] };
    if (!r.ok || j.error) return { ok: false, lensUrl, error: j.error ? `Google Lens: ${j.error}` : `La búsqueda falló (${r.status}).` };
    const num = (v: unknown) => (typeof v === "number" && v > 0 ? v : null);
    const matches: LensMatch[] = (j.visual_matches ?? [])
      .slice(0, 20)
      .filter((m) => typeof m.image === "string" && /^https:\/\//.test(m.image as string))
      .map((m) => ({
        title: String(m.title ?? ""), source: String(m.source ?? ""), link: String(m.link ?? ""),
        image: m.image as string, thumbnail: String(m.thumbnail ?? m.image),
        width: num(m.image_width), height: num(m.image_height),
      }));
    // Mejor resultado: el de mayor resolución entre los primeros (los más parecidos)
    const px = (m: LensMatch) => (m.width && m.height ? m.width * m.height : 0);
    const ranked = [...matches.slice(0, 10)].sort((a, b) => px(b) - px(a)).concat(matches.slice(10));
    return { ok: true, data: { matches: ranked.slice(0, 12), lensUrl, imageUrl } };
  } catch (e) {
    return fail(e);
  }
}

/** Reemplaza la imagen principal del producto (devuelve la anterior para poder deshacer). */
export async function setMainImage(productId: string, path: string): Promise<Result<{ previous: string | null }>> {
  const okPath = /^(\/catalogo\/[\w.-]+\.jpg|products\/[\w-]+\.jpg)$/.test(path);
  if (!z.string().uuid().safeParse(productId).success || !okPath) return { ok: false, error: "Datos inválidos." };
  try {
    const sb = await requireAdmin();
    const { data, error } = await sb.from("products").select("images").eq("id", productId).single();
    if (error) return fail(error);
    const images = [...((data?.images as string[]) ?? [])];
    const previous = images[0] ?? null;
    if (images.length) images[0] = path; else images.push(path);
    const up = await sb.from("products").update({ images }).eq("id", productId);
    if (up.error) return fail(up.error);
    { const pl = await productLabel(sb, productId); await logChange(sb, "Imágenes", `Foto principal cambiada: ${pl.name}`, "", pl.sku); }
    refresh();
    return { ok: true, data: { previous } };
  } catch (e) {
    return fail(e);
  }
}

/** Reemplaza la lista completa de fotos de un producto (la primera es la principal). */
export async function setProductImages(productId: string, images: string[]): Promise<Result<null>> {
  const okPath = (x: string) => /^(\/catalogo\/[\w.-]+\.jpg|products\/[\w-]+\.(jpg|jpeg|png|webp))$/.test(x);
  if (!z.string().uuid().safeParse(productId).success || !Array.isArray(images) || images.length > 10 || !images.every(okPath)) return { ok: false, error: "Datos inválidos." };
  try {
    const sb = await requireAdmin();
    const up = await sb.from("products").update({ images: [...new Set(images)] }).eq("id", productId);
    if (up.error) return fail(up.error);
    { const pl = await productLabel(sb, productId); await logChange(sb, "Imágenes", `Fotos actualizadas: ${pl.name} (${images.length})`, "", pl.sku); }
    refresh();
    return { ok: true, data: null };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------- historial (Textos)

const Note = z.object({
  area: z.string().trim().min(1).max(40),
  title: z.string().trim().min(3, "Escribí al menos 3 letras.").max(300),
  detail: z.string().trim().max(2000).default(""),
  ref: z.string().trim().max(200).default(""),
});

/** Agrega una nota a mano en el historial de cambios. */
export async function addChangeNote(input: z.input<typeof Note>): Promise<Result<{ id: number }>> {
  const parsed = Note.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  try {
    const sb = await requireAdmin();
    const { data: { user } } = await sb.auth.getUser();
    const { data, error } = await sb.from("change_log").insert({ ...parsed.data, source: "manual", author: user?.email ?? "" }).select("id").single();
    if (error) return fail(error);
    return { ok: true, data: { id: data.id as number } };
  } catch (e) {
    return fail(e);
  }
}

/** Borra una entrada del historial (solo las notas cargadas a mano). */
export async function deleteChangeNote(id: number): Promise<Result> {
  if (!Number.isInteger(id) || id <= 0) return { ok: false, error: "Datos inválidos." };
  try {
    const sb = await requireAdmin();
    const { error } = await sb.from("change_log").delete().eq("id", id).eq("source", "manual");
    if (error) return fail(error);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------- orden de visualización

const DisplayOrder = z.object({
  categoryId: z.string().uuid(),
  ids: z.array(z.string().uuid()).max(1000),
  cols: z.number().int().min(3).max(6),
});

/** Guarda el orden manual de los productos de una categoría (1, 2, 3…) y cuántos se ven por fila. */
export async function saveDisplayOrder(input: z.input<typeof DisplayOrder>): Promise<Result> {
  const parsed = DisplayOrder.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  const { categoryId, ids, cols } = parsed.data;
  try {
    const sb = await requireAdmin();
    for (let i = 0; i < ids.length; i += 25) {
      const res = await Promise.all(ids.slice(i, i + 25).map((id, k) => sb.from("products").update({ sort_order: i + k + 1 }).eq("id", id).eq("category_id", categoryId)));
      const bad = res.find((r) => r.error);
      if (bad?.error) return fail(bad.error);
    }
    const up = await sb.from("categories").update({ grid_cols: cols }).eq("id", categoryId);
    if (up.error) return fail(up.error);
    await logChange(sb, "Catálogo", `Orden de visualización guardado: ${await categoryName(sb, categoryId)}`, `${ids.length} productos · ${cols} por fila`);
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Vuelve al orden automático (por tipo y material) en una categoría. */
export async function resetDisplayOrder(categoryId: string): Promise<Result> {
  if (!z.string().uuid().safeParse(categoryId).success) return { ok: false, error: "Datos inválidos." };
  try {
    const sb = await requireAdmin();
    const { error } = await sb.from("products").update({ sort_order: null }).eq("category_id", categoryId);
    if (error) return fail(error);
    await sb.from("categories").update({ grid_cols: null }).eq("id", categoryId);
    await logChange(sb, "Catálogo", `Orden de visualización: ${await categoryName(sb, categoryId)} vuelve al orden automático`);
    refresh();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ---------------------------------------------------------------- contracara (datos internos de compra)

/** Enteros: acepta «10.000» o «10 000» (separador de miles). */
const optInt = (max: number) => z.preprocess((v) => (v === "" || v === null || v === undefined ? null : Number(String(v).replace(/[.\s]/g, ""))), z.number().int().min(0).max(max).nullable());
const optNum = (max: number) => z.preprocess((v) => {
  if (v === "" || v === null || v === undefined) return null;
  if (typeof v === "number") return v;
  const s = String(v).trim().replace(/\s/g, "");
  return Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, "") : s);
}, z.number().min(0).max(max).nullable());
const Sourcing = z.object({
  product_id: z.string().uuid(),
  supplier: z.string().trim().max(160).default(""),
  link: z.string().trim().max(600).refine((v) => !v || /^https?:\/\//i.test(v), "El link tiene que empezar con http:// o https://").default(""),
  cost: optNum(1e9),
  currency: z.enum(["USD", "ARS", "CNY", "EUR"]).default("USD"),
  moq: optInt(1e7),
  lead_time: z.string().trim().max(160).default(""),
  units_per_box: optInt(1e6),
  box_volume_m3: optNum(1000),
  box_weight_kg: optNum(100000),
  box_dimensions: z.string().trim().max(160).default(""),
  material_measures: z.string().trim().max(600).default(""),
  certifications: z.string().trim().max(600).default(""),
  restock: z.string().trim().max(600).default(""),
  photos_authorized: z.enum(["", "si", "no", "consultar"]).default(""),
  photos_note: z.string().trim().max(400).default(""),
  notes: z.string().trim().max(2000).default(""),
  // Planilla de clasificación INGES
  inges_order: z.string().trim().max(80).default(""),
  customs_name: z.string().trim().max(300).default(""),
  customs_description: z.string().trim().max(2000).default(""),
  origin: z.string().trim().max(120).default(""),
  operating_details: z.string().trim().max(2000).default(""),
  material_composition: z.string().trim().max(600).default(""),
  sample: z.string().trim().max(300).default(""),
  customs_notes: z.string().trim().max(2000).default(""),
  total_pcs: optInt(1e9),
  total_cartons: optInt(1e8),
  total_cbm: optNum(1e6),
  fob_djai: optNum(1e9),
  net_weight_g: optNum(1e7),
  shipping_mode: z.enum(["", "maritimo", "aereo"]).default(""),
  loading_port: z.string().trim().max(160).default(""),
  hs_code: z.string().trim().max(40).default(""),
});
export type SourcingInput = z.input<typeof Sourcing>;

/** Guarda la contracara (datos internos de compra y logística) de un producto. Solo administradores. */
export async function saveSourcing(input: SourcingInput): Promise<Result<{ updated_at: string; row: SourcingRow }>> {
  const parsed = Sourcing.safeParse(input);
  if (!parsed.success) return zodFail(parsed.error);
  try {
    const sb = await requireAdmin();
    const { data: { user } } = await sb.auth.getUser();
    const { data, error } = await sb.from("product_sourcing").upsert({ ...parsed.data, updated_at: new Date().toISOString(), updated_by: user?.email ?? "" }).select("*").single();
    if (error) return fail(error);
    const pl = await productLabel(sb, parsed.data.product_id);
    await logChange(sb, "Contracara", `Contracara actualizada: ${pl.name}`, "", pl.sku);
    revalidatePath("/admin/contracara");
    return { ok: true, data: { updated_at: data.updated_at as string, row: data as SourcingRow } };
  } catch (e) {
    return fail(e);
  }
}
