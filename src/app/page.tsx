import type { Metadata } from "next";
import { HeroCarousel } from "@/components/HeroCarousel";
import { HomeCatBar } from "@/components/HomeCatBar";
import { getStore } from "@/lib/data";
import { FEATURED } from "@/lib/featured";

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
  return (
    <div className="wrap home-hc">
      <h1 className="sr-only">Saggio · Equipamiento profesional para la hospitalidad</h1>
      <HomeCatBar />
      <HeroCarousel slides={slides} />
    </div>
  );
}
