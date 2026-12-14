import Link from "next/link";
import { mediaUrl } from "@/lib/env";
import type { Category, Product } from "@/lib/types";
import { groupOf } from "@/lib/groups";
import { CategoryIcon } from "./CategoryIcon";

/** Imagen de cada categoría (recortes sobre blanco, que se funden con el fondo marfil). Las que no tienen foto usan su ilustración. */
const IMG: Record<string, string> = {
  vajilla: "/categorias/vajilla-blanca.jpg", platos: "/categorias/platos.jpg", bowls: "/categorias/bowls.jpg", "fuentes-y-bandejas": "/categorias/fuentes-y-bandejas.jpg",
  cubiertos: "/categorias/cubiertos.jpg", cafe: "/categorias/cafe-2.jpg", cristaleria: "/categorias/cristaleria.jpg", servicio: "/categorias/servicio.jpg",
  "decoracion-y-presentacion": "/categorias/decoracion-y-presentacion.jpg", sillas: "/categorias/sillas.jpg", sillones: "/categorias/sofas-y-lounge.jpg",
  mesas: "/categorias/mesas.jpg", banquetas: "/categorias/banquetas.jpg",
  "sofas-y-lounge": "/categorias/sofas.jpg", "camas-y-cabeceras": "/categorias/camas.jpg",
  "mesas-de-luz-y-auxiliares": "/categorias/mesas-de-luz.jpg", "armarios-y-almacenamiento": "/categorias/armarios.jpg",
};
/** Orden de la grilla (seis por fila en computadora); el resto de las categorías activas va al final. */
const ORDER = ["sillas", "mesas", "cristaleria", "cubiertos", "vajilla", "cafe", "platos", "bowls", "fuentes-y-bandejas", "servicio", "decoracion-y-presentacion", "sillones", "sofas-y-lounge", "banquetas", "camas-y-cabeceras", "mesas-de-luz-y-auxiliares", "armarios-y-almacenamiento", "mostradores-y-recepcion"];
/** Nombres cortos para la tarjeta. */
const SHORT: Record<string, string> = { servicio: "Servicio y cocina", "sofas-y-lounge": "Sofás y módulos", "mesas-de-luz-y-auxiliares": "Mesas de luz y auxiliares", mesas: "Mesas", cristaleria: "Cristalería", "escritorios": "Escritorios" };

/** Portada · «Explorá por categoría»: grilla de tarjetas horizontales (imagen a la izquierda, nombre a la derecha). */
export function HomeCategories({ categories, products }: { categories: Category[]; products: Product[] }) {
  const cats = categories
    .filter((c) => c.active && !c.is_offers && groupOf(c) !== null)
    .sort((a, b) => (ORDER.indexOf(a.slug) + 1 || 99) - (ORDER.indexOf(b.slug) + 1 || 99));
  return (
    <section className="hk" aria-labelledby="hk-t">
      <div className="hk-head">
        <span className="hx-rule" aria-hidden />
        <h2 id="hk-t">Explorá por categoría</h2>
      </div>
      <ul className="hk-grid">
        {cats.map((c) => {
          const img = IMG[c.slug] ?? mediaUrl(c.image_path) ?? mediaUrl(products.find((p) => p.category_id === c.id && p.images.length)?.images[0]);
          return (
            <li key={c.id}>
              <Link href={`/catalogo?cat=${c.slug}`} className="hk-card">
                <span className={`hk-img${img ? "" : " ic"}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {img ? <img src={img} alt="" loading="lazy" decoding="async" /> : <CategoryIcon slug={c.slug} group={groupOf(c)} />}
                </span>
                <span className="hk-name">{SHORT[c.slug] ?? c.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
