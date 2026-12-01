import type { Metadata } from "next";
import { HeroCarousel } from "@/components/HeroCarousel";
import { HomeCatBar } from "@/components/HomeCatBar";
import { HomeCategories } from "@/components/HomeCategories";
import { HomeExplore, type ExploreItem } from "@/components/HomeExplore";
import { getStore } from "@/lib/data";
import { FEATURED } from "@/lib/featured";
import { groupOf } from "@/lib/groups";

export const revalidate = 300;
export const metadata: Metadata = {
  title: { absolute: "Saggio · Equipamiento profesional para la hospitalidad" },
  description: "Mobiliario, vajilla, cristalería y bazar para hoteles y restaurantes. Conocé los productos destacados y pedí tu cotización por WhatsApp.",
  alternates: { canonical: "/" },
};

/** Portada: barra de categorías principales y el carrusel de productos destacados, entre el encabezado y el pie. El catálogo está en /catalogo. */
export default async function Home() {
  const { products, categories } = await getStore();
  // Solo los destacados publicados (si un producto se archiva u oculta, sale del carrusel)
  const slides = FEATURED.flatMap((f) => {
    const p = products.find((x) => x.sku === f.sku);
    if (!p) return [];
    const c = categories.find((x) => x.id === p.category_id);
    return [{ ...f, title: p.name, href: `/producto/${p.slug}`, catHref: c ? `/categoria/${c.slug}` : undefined, catLabel: c ? `Ver ${c.name.toLowerCase()}` : undefined }];
  });
  // Solo Bazar, alternando categorías para que el carrusel muestre variedad desde la primera tarjeta
  const MIX = ["vajilla", "cristaleria", "cubiertos", "cafe", "platos", "bowls", "fuentes-y-bandejas", "decoracion-y-presentacion", "servicio"];
  const actives = categories.filter((c) => c.active && !c.is_offers && groupOf(c) === "bazar").sort((a, b) => (MIX.indexOf(a.slug) + 1 || 99) - (MIX.indexOf(b.slug) + 1 || 99));
  const explore = pickExplore(products, actives.map((c) => c.id));
  return (
    <div className="wrap home-hc">
      <h1 className="sr-only">Saggio · Equipamiento profesional para la hospitalidad</h1>
      <HomeCatBar />
      <HeroCarousel slides={slides} />
      <HomeExplore items={explore} />
      <HomeCategories categories={categories} products={products} />
    </div>
  );
}

/** Frase corta para la tarjeta: la primera oración de la descripción que no sea el nombre, sin el texto de colección. */
function shortLine(p: { name: string; description: string }) {
  const parts = p.description.split(/(?<=\.)\s+/).map((x) => x.trim().replace(/\.$/, "")).filter(Boolean);
  const pick = parts.find((x) => x.toLowerCase() !== p.name.toLowerCase().replace(/\.$/, "") && !/colecci[oó]n|consult[aá]/i.test(x)) ?? "";
  return pick.length > 64 ? `${pick.slice(0, 62).replace(/[\s,;:·–-]+\S*$/, "")}…` : pick;
}

/** «Explorá más productos»: productos publicados con foto, alternando categorías (primero los destacados de cada una). */
function pickExplore(products: import("@/lib/types").Product[], catIds: string[]): ExploreItem[] {
  const pools = catIds
    .map((id) => products.filter((p) => p.category_id === id && p.images.length && !p.staged).sort((a, b) => Number(b.tag === "destacado") - Number(a.tag === "destacado") || Number(b.featured) - Number(a.featured)))
    .filter((l) => l.length);
  const out: ExploreItem[] = [];
  for (let round = 0; out.length < 18 && round < 6; round++)
    for (const l of pools) {
      const p = l[round];
      if (p && out.length < 18) out.push({ id: p.id, sku: p.sku, slug: p.slug, name: p.name, images: p.images.slice(0, 1), placeholder: p.placeholder, tag: p.tag, variants: p.variants, line: shortLine(p) });
    }
  return out;
}
