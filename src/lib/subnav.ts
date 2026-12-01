import { CHAIR_TYPES, CHAIRS_SLUG, chairTypesOf, isChair } from "./chair-types";
import type { Product } from "./types";
import { VAJILLA_SLUG, VAJILLA_TYPES, vajillaTypesOf } from "./vajilla-types";
import { BOWLS_TYPES, CAFE_TYPES, CAMAS_TYPES, CRISTALERIA_TYPES, CUBIERTOS_TYPES, DECORACION_TYPES, SERVICIO_TYPES, FUENTES_TYPES, PLATOS_TYPES, typesBy } from "./bazar-types";

/**
 * Navegación visual por tipo dentro de una categoría (tarjetas con foto debajo del título).
 * Hoy: Sillas, Vajilla, Platos, Bowls, Fuentes y bandejas, Cubiertos y Café y té (con Tazas en dos niveles).
 * Un producto puede estar en varios tipos. Los tipos salen del texto del producto y, además,
 * se pueden asignar a mano desde el panel (columna chair_tags de products).
 */
export type SubType = { key: string; label: string; rep?: string; /** Subcategoría hija: se muestra al elegir su madre. */ parent?: string };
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
  cubiertos: {
    slug: "cubiertos",
    allLabel: "Todos los cubiertos",
    line: "Líneas de cubiertos para cada estilo de mesa, de la clásica a la de color.",
    types: CUBIERTOS_TYPES,
    member: (_p, s) => s === "cubiertos",
    typesOf: typesBy(CUBIERTOS_TYPES, { desc: true }),
    showEmpty: true,
  },
  cafe: {
    slug: "cafe",
    allLabel: "Todo café y té",
    line: "Tazas, teteras y accesorios para el servicio de café y té.",
    types: CAFE_TYPES,
    member: (_p, s) => s === "cafe",
    typesOf: typesBy(CAFE_TYPES),
    showEmpty: true,
  },
  cristaleria: {
    slug: "cristaleria",
    allLabel: "Toda la cristalería",
    line: "Vasos, copas, cristalería de servicio y accesorios de coctelería para la barra y el salón.",
    types: CRISTALERIA_TYPES,
    member: (_p, s) => s === "cristaleria",
    typesOf: typesBy(CRISTALERIA_TYPES, { desc: true }),
    showEmpty: true,
  },
  "decoracion-y-presentacion": {
    slug: "decoracion-y-presentacion",
    allLabel: "Toda la decoración y presentación",
    line: "Decoración de mesa, presentación de alimentos, exhibición y accesorios para el salón.",
    types: DECORACION_TYPES,
    member: (_p, s) => s === "decoracion-y-presentacion",
    typesOf: typesBy(DECORACION_TYPES),
    showEmpty: true,
  },
  servicio: {
    slug: "servicio",
    allLabel: "Todo servicio y cocina",
    line: "Utensilios, cuchillería, cocción, conservación y equipamiento de buffet para cocinas profesionales.",
    types: SERVICIO_TYPES,
    member: (_p, s) => s === "servicio",
    typesOf: typesBy(SERVICIO_TYPES),
    showEmpty: true,
  },
  "camas-y-cabeceras": {
    slug: "camas-y-cabeceras",
    allLabel: "Todas las camas",
    line: "Camas, cabeceras y sommiers en todas las medidas, para hoteles y alojamientos.",
    types: CAMAS_TYPES,
    member: (_p, s) => s === "camas-y-cabeceras",
    typesOf: typesBy(CAMAS_TYPES, { desc: true }),
    showEmpty: true,
  },
};

/** Navegación que corresponde a un producto en el panel (para mostrar sus casillas de tipo). */
export function subnavOfProduct(p: Product, catSlug: string | undefined): SubNav | null {
  return Object.values(SUBNAVS).find((n) => n.member(p, catSlug)) ?? null;
}
export const ALL_SUB_KEYS = Object.values(SUBNAVS).flatMap((n) => n.types.map((t) => t.key));
