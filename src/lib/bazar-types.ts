import { norm } from "./product-order";
import type { Product } from "./types";

/**
 * Subcategorías (tarjetas con foto) de Platos, Bowls y Fuentes y bandejas.
 * Cada producto cae en las que indica su nombre y, además, en las que se le marquen a mano en el panel.
 * Las claves llevan prefijo (pl-, bo-, fb-) para no mezclarse con las de otras secciones.
 */
type Rule = { key: string; label: string; test?: (t: string, p: Product) => boolean };

const txt = (p: Product) => norm(`${p.name} ${p.materials ?? ""}`);

export const PLATOS_TYPES: Rule[] = [
  { key: "pl-playos", label: "Platos playos", test: (t) => /playo|coupe/.test(t) || (/^plato (de (ceramica|porcelana)|blanco)/.test(t) && !/postre|hondo|cuadrad/.test(t)) },
  { key: "pl-hondos", label: "Platos hondos", test: (t) => /hondo/.test(t) },
  { key: "pl-postre", label: "Platos de postre", test: (t) => /postre/.test(t) },
  { key: "pl-pan", label: "Platos de pan", test: (t) => /\bpan\b|pan y manteca/.test(t) },
  { key: "pl-pasta", label: "Platos para pasta", test: (t) => /pasta/.test(t) },
  { key: "pl-presentacion", label: "Platos de presentación", test: (t) => /presentacion|bajo ?plato|sitio|charger/.test(t) },
  { key: "pl-tazas", label: "Platos para tazas", test: (t) => /para taza|plato de taza|platillo/.test(t) },
  { key: "pl-pizza", label: "Platos para pizza", test: (t) => /pizza/.test(t) },
  { key: "pl-especiales", label: "Platos especiales", test: (t) => /cuadrad|rectangular|hexagonal|triangular|forma de flor|platito|soja|condimento/.test(t) },
];

export const BOWLS_TYPES: Rule[] = [
  { key: "bo-pequenos", label: "Bowls pequeños", test: (t) => /pequen|salsero|\bdip\b|mini/.test(t) },
  { key: "bo-desayuno", label: "Bowls de desayuno", test: (t) => /desayuno|cereal|yogur/.test(t) },
  { key: "bo-soperos", label: "Bowls soperos", test: (t) => /soper|sopa|caldo|consome/.test(t) },
  { key: "bo-ensaladas", label: "Bowls para ensaladas", test: (t) => /ensalad/.test(t) },
  { key: "bo-orientales", label: "Bowls orientales", test: (t, p) => /^ORI-/i.test(p.sku ?? "") || /oriental|poke|ramen|lacado|arroz/.test(t) },
  { key: "bo-principales", label: "Bowls para platos principales", test: (t) => /principal|poke|\b1[0-9]{3} ?ml/.test(t) },
  { key: "bo-postre", label: "Bowls de postre", test: (t) => /postre/.test(t) },
  { key: "bo-servicio", label: "Bowls de servicio", test: (t) => /servicio|ensaladera|set de bowls/.test(t) },
  { key: "bo-ramequines", label: "Ramequines", test: (t) => /ramequin|ramekin/.test(t) },
];

const fuente = (t: string) => /fuente/.test(t);
const bandeja = (t: string) => /bandeja|base de madera/.test(t);
export const FUENTES_TYPES: Rule[] = [
  { key: "fb-redondas", label: "Fuentes redondas", test: (t) => fuente(t) && /redond/.test(t) },
  { key: "fb-ovaladas", label: "Fuentes ovaladas", test: (t) => fuente(t) && /oval/.test(t) },
  { key: "fb-rectangulares", label: "Fuentes rectangulares", test: (t) => fuente(t) && /rectang/.test(t) },
  { key: "fb-cuadradas", label: "Fuentes cuadradas", test: (t) => fuente(t) && /cuadrad/.test(t) },
  { key: "fb-horno", label: "Fuentes para horno", test: (t) => /horno|asadera|gratin/.test(t) },
  { key: "fb-servir", label: "Fuentes para servir", test: (t) => fuente(t) && /servir/.test(t) },
  { key: "fb-hondas", label: "Fuentes hondas", test: (t) => fuente(t) && /honda/.test(t) },
  { key: "fb-presentacion", label: "Bandejas de presentación", test: (t) => bandeja(t) && /presentacion|con patas|sushi|nigiri|maki|rolls/.test(t) },
  { key: "fb-servicio", label: "Bandejas de servicio", test: (t) => bandeja(t) && /servicio|camarero|mozo/.test(t) },
  { key: "fb-aperitivos", label: "Bandejas para aperitivos", test: (t) => bandeja(t) && /aperitivo|tapas|snack|picada|maki|nigiri/.test(t) },
  { key: "fb-buffet", label: "Bandejas para buffet", test: (t) => /buffet|gastronorm/.test(t) },
  { key: "fb-antideslizantes", label: "Bandejas antideslizantes", test: (t) => /antidesliz/.test(t) },
  { key: "fb-compartimentos", label: "Bandejas con compartimentos", test: (t) => /compartim|divisiones|divisor/.test(t) },
  { key: "fb-asas", label: "Bandejas con asas", test: (t) => bandeja(t) && /\basas\b|manijas/.test(t) },
  { key: "fb-pie", label: "Bandejas para pie", test: (t) => /con pie\b|pedestal|para pie\b/.test(t) },
  { key: "fb-pasteleria", label: "Bandejas para pastelería", test: (t) => /pasteler|torta|tortera|tarta|cake/.test(t) },
];

/** Tipos de un producto según las reglas de su sección y lo marcado a mano (columna chair_tags). */
export function typesBy(rules: Rule[]) {
  const keys = rules.map((r) => r.key);
  return (p: Product): Set<string> => {
    const t = txt(p);
    const s = new Set<string>();
    for (const r of rules) if (r.test?.(t, p)) s.add(r.key);
    for (const k of p.chair_tags ?? []) if (keys.includes(k)) s.add(k);
    return s;
  };
}
export const BAZAR_SUB_KEYS = [...PLATOS_TYPES, ...BOWLS_TYPES, ...FUENTES_TYPES].map((r) => r.key);
