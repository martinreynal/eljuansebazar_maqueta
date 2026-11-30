import { norm } from "./product-order";
import type { Product } from "./types";

/** Subcategorías de Vajilla (tarjetas con foto). Un producto puede estar en más de una (p. ej. gres marmolado). */
export const VAJILLA_SLUG = "vajilla";
export const VAJILLA_TYPES = [
  { key: "blanca", label: "Vajilla blanca", rep: "BLC-02" },
  { key: "gres", label: "Vajilla de gres", rep: "GR4-08" },
  { key: "color", label: "Vajilla de color", rep: "COL-01" },
  { key: "decorada", label: "Vajilla decorada", rep: "FLO-02" },
  { key: "marmolada", label: "Vajilla marmolada", rep: "MAR-04" },
  { key: "melamina", label: "Vajilla de melamina" },
] as const;
const KEYS: string[] = VAJILLA_TYPES.map((t) => t.key);

/** Tipos de un producto de vajilla: por su línea (prefijo del código), su texto y lo asignado a mano en el panel. */
export function vajillaTypesOf(p: Product): Set<string> {
  const s = new Set<string>();
  const sku = (p.sku ?? "").toUpperCase();
  const t = norm(`${p.name} ${p.materials}`);
  if (/^(BLC|EST-01)/.test(sku) || (/porcelana blanca|ceramica blanca/.test(t) && !/^(FLO|RAY|HOJ)/.test(sku))) s.add("blanca");
  if (/^(GR\d|GRL)/.test(sku) || /\bgres\b/.test(t)) s.add("gres");
  if (/^(COL|NAV)/.test(sku)) s.add("color");
  if (/^(FLO|HOJ|RAY)/.test(sku) || /decorad|floral|flores/.test(t)) s.add("decorada");
  if (/^MAR/.test(sku) || /marmolad|marmol/.test(t)) s.add("marmolada");
  if (/melamina/.test(t)) s.add("melamina");
  for (const k of p.chair_tags ?? []) if (KEYS.includes(k)) s.add(k);
  return s;
}
