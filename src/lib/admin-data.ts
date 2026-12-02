import "server-only";
import { fetchAll } from "./fetch-all";
import { DESIGN_DEFAULTS } from "./data";
import { requireAdmin } from "./auth";
import { ALL_FIELDS, countFilled, type SourcingValues } from "./sourcing";
import type { Category, CustomWork, Faq, Product, Settings } from "./types";

/** Cuántos datos de contracara tiene cargados cada producto (0 = «Sin contracara»). */
export async function sourcingFilled(): Promise<Record<string, number>> {
  const sb = await requireAdmin();
  const { data, error } = await fetchAll(() => sb.from("product_sourcing").select(["product_id", ...ALL_FIELDS].join(", ")).order("product_id"));
  if (error) throw new Error(error.message);
  return Object.fromEntries(((data ?? []) as unknown as (Partial<SourcingValues> & { product_id: string })[]).map((r) => [r.product_id, countFilled(r, ALL_FIELDS)]));
}

/** Datos completos para el panel (incluye ocultos, archivados y categorías inactivas). */
export async function adminData() {
  const sb = await requireAdmin();
  const [p, c, s, f, w] = await Promise.all([
    fetchAll(() => sb.from("products").select("*").order("created_at", { ascending: false }).order("id")),
    sb.from("categories").select("*").order("position"),
    sb.from("settings").select("*").eq("id", 1).single(),
    sb.from("faqs").select("*").order("position"),
    sb.from("custom_works").select("*").order("position"),
  ]);
  const err = p.error || c.error || s.error || f.error || w.error;
  if (err) throw new Error(err.message);
  const settings = s.data as Settings;
  settings.design = { ...DESIGN_DEFAULTS, ...(settings.design ?? {}) };
  return {
    products: (p.data as Product[]).map((x) => ({ ...x, price: x.price == null ? null : Number(x.price), old_price: x.old_price == null ? null : Number(x.old_price) })),
    categories: c.data as Category[],
    settings,
    faqs: f.data as Faq[],
    works: w.data as CustomWork[],
  };
}
