import { CHAIR_TYPES, CHAIRS_SLUG, chairTypesOf, isChair } from "./chair-types";
import type { Product } from "./types";
import { VAJILLA_SLUG, VAJILLA_TYPES, vajillaTypesOf } from "./vajilla-types";
import { BOWLS_TYPES, FUENTES_TYPES, PLATOS_TYPES, typesBy } from "./bazar-types";

/**
 * Navegación visual por tipo dentro de una categoría (tarjetas con foto debajo del título).
 * Hoy: Sillas, Vajilla, Platos, Bowls y Fuentes y bandejas.
 * Un producto puede estar en varios tipos. Los tipos salen del texto del producto y, además,
 * se pueden asignar a mano desde el panel (columna chair_tags de products).
 */
export type SubType = { key: string; label: string; rep?: string };
export type SubNav = {
  slug: string;
  allLabel: string;
  line: string;
  types: readonly SubType[];
  /** ¿El producto forma parte de esta sección? (Sillas suma las sillas de exterior). */
  member: (p: Product, catSlug: string | undefined) => boolean;
  typesOf: (p: Product, catSlug: string | undefined) => Set<string>;
  /** Mostrar también las tarjetas de tipos que todavía no tienen productos. */
  showEmpty?: boolean;
  /** Agrupar el listado en bloques con título, uno por tipo y en este orden (cada producto va en un solo bloque). */
  blocks?: boolean;
};

export const SUBNAVS: Record<string, SubNav> = {
  [CHAIRS_SLUG]: {
    slug: CHAIRS_SLUG,
    allLabel: "Todas las sillas y sillones",
    line: "Soluciones de mobiliario para restaurantes, hoteles y espacios gastronómicos.",
    types: CHAIR_TYPES,
    member: (p, s) => isChair(p, s),
    typesOf: (p, s) => chairTypesOf(p, s) as Set<string>,
  },
  [VAJILLA_SLUG]: {
    slug: VAJILLA_SLUG,
    allLabel: "Toda la vajilla",
    line: "Juegos y sets para el servicio de mesa de restaurantes, hoteles y eventos.",
    types: VAJILLA_TYPES,
    member: (_p, s) => s === VAJILLA_SLUG,
    typesOf: (p) => vajillaTypesOf(p),
    showEmpty: true,
  },
  platos: {
    slug: "platos",
    allLabel: "Todos los platos",
    line: "Platos para cada momento del servicio, de la entrada al postre.",
    types: PLATOS_TYPES,
    member: (_p, s) => s === "platos",
    typesOf: typesBy(PLATOS_TYPES),
    showEmpty: true,
  },
  bowls: {
    slug: "bowls",
    allLabel: "Todos los bowls",
    line: "Bowls para desayunos, sopas, ensaladas, platos principales y servicio.",
    types: BOWLS_TYPES,
    member: (_p, s) => s === "bowls",
    typesOf: typesBy(BOWLS_TYPES),
    showEmpty: true,
  },
  "fuentes-y-bandejas": {
    slug: "fuentes-y-bandejas",
    allLabel: "Todas las fuentes y bandejas",
    line: "Fuentes para horno y servicio, y bandejas para presentar, servir y exhibir.",
    types: FUENTES_TYPES,
    member: (_p, s) => s === "fuentes-y-bandejas",
    typesOf: typesBy(FUENTES_TYPES),
    showEmpty: true,
  },
};

/** Navegación que corresponde a un producto en el panel (para mostrar sus casillas de tipo). */
export function subnavOfProduct(p: Product, catSlug: string | undefined): SubNav | null {
  return Object.values(SUBNAVS).find((n) => n.member(p, catSlug)) ?? null;
}
export const ALL_SUB_KEYS = Object.values(SUBNAVS).flatMap((n) => n.types.map((t) => t.key));
