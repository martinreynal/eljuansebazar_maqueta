import { norm } from "./product-order";
import type { Product } from "./types";

/**
 * Subcategorías (tarjetas con foto) de Platos, Bowls y Fuentes y bandejas.
 * Cada producto cae en las que indica su nombre y, además, en las que se le marquen a mano en el panel.
 * Las claves llevan prefijo (pl-, bo-, fb-) para no mezclarse con las de otras secciones.
 */
type Rule = { key: string; label: string; parent?: string; test?: (t: string, p: Product) => boolean };

const txt = (p: Product, desc = false) => norm(`${p.name} ${p.materials ?? ""}${desc ? ` ${p.description ?? ""}` : ""}`);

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

/** Cubiertos: el nombre suele ser solo la línea («Cubiertos Capri 18/10»), así que también se mira la descripción. */
export const CUBIERTOS_TYPES: Rule[] = [
  { key: "cu-clasica", label: "Clásica", test: (t) => /clasic|tradicional|filet|baguette|\b18\/10\b/.test(t) && !/negr|dorad|cobr|madera|martillad/.test(t) },
  { key: "cu-plateada-mate", label: "Plateada mate", test: (t) => /satinad|cepillad|plateado mate|acero mate|terminacion mate/.test(t) && !/negr|dorad|cobr/.test(t) },
  { key: "cu-dorada", label: "Dorada", test: (t) => /dorad|\boro\b|gold/.test(t) },
  { key: "cu-negra", label: "Negra", test: (t) => /\bnegr/.test(t) && !/madera oscura/.test(t) },
  { key: "cu-cobriza", label: "Cobriza", test: (t) => /cobr|rose ?gold|oro rosa/.test(t) },
  { key: "cu-madera", label: "Mango de madera", test: (t) => /mango(s)? (curvo |recto |decorativo )?de madera|mangos? de madera/.test(t) },
  { key: "cu-vintage", label: "Vintage", test: (t) => /vintage|retro|antigu|bulbo|labrad|cincelad|artesanal/.test(t) },
  { key: "cu-martillada", label: "Martillada", test: (t) => /martillad/.test(t) },
  { key: "cu-economica", label: "Línea económica", test: (t) => /\b18\/0\b|economic|linea basica/.test(t) },
];

/** Café y té: «Tazas» tiene subcategorías propias (espresso, café, capuccino, latte, té, mugs). */
const isCup = (t: string) => /\btaza|\bmug\b|tazon|vaso de vidrio (de doble pared|para cafe)/.test(t);
export const CAFE_TYPES: Rule[] = [
  { key: "ct-tazas", label: "Tazas", test: (t) => isCup(t) },
  { key: "ct-espresso", label: "Tazas de espresso", parent: "ct-tazas", test: (t) => isCup(t) && /espresso|expreso|ristretto|\b3 ?oz|doble pared, 100/.test(t) && !/cappuccino|capuchino/.test(t) },
  { key: "ct-cafe", label: "Tazas de café", parent: "ct-tazas", test: (t) => isCup(t) && /(taza|vaso)[^.]*\bcafe\b/.test(t) && !/espresso|cappuccino|latte|\bmug\b/.test(t) },
  { key: "ct-capuccino", label: "Tazas de capuccino", parent: "ct-tazas", test: (t) => /cappuccino|capuchino|capuccino/.test(t) },
  { key: "ct-latte", label: "Tazas de latte", parent: "ct-tazas", test: (t) => /latte/.test(t) },
  { key: "ct-te", label: "Tazas de té", parent: "ct-tazas", test: (t) => isCup(t) && /\bde te\b|para te\b|\bte\b/.test(t) },
  { key: "ct-mugs", label: "Mugs y tazones", parent: "ct-tazas", test: (t) => /\bmug\b|tazon/.test(t) },
  { key: "ct-teteras", label: "Teteras", test: (t) => /tetera/.test(t) },
  { key: "ct-lecheras", label: "Lecheras y cremeras", test: (t) => /lechera|cremera|jarrita/.test(t) },
  { key: "ct-azucareras", label: "Azucareras y portasobres", test: (t) => /azucarer|portasobre|porta sobre/.test(t) },
  { key: "ct-prensas", label: "Prensas y cafeteras", test: (t) => /prensa|french press|cafetera|moka/.test(t) },
  { key: "ct-infusores", label: "Infusores y filtros", test: (t) => /infusor|filtro|colador/.test(t) },
  { key: "ct-baristas", label: "Accesorios para baristas", test: (t) => /barista|tamper|espumador|pitcher|jarra para leche/.test(t) },
];

/** Tipos de un producto según las reglas de su sección y lo marcado a mano (columna chair_tags).
 *  Si cae en una subcategoría hija (p. ej. Tazas de espresso), también cuenta en la madre (Tazas). */
export function typesBy(rules: Rule[], opts: { desc?: boolean } = {}) {
  const keys = rules.map((r) => r.key);
  const parentOf = new Map(rules.filter((r) => r.parent).map((r) => [r.key, r.parent!]));
  return (p: Product): Set<string> => {
    const t = txt(p, opts.desc);
    const s = new Set<string>();
    for (const r of rules) if (r.test?.(t, p)) s.add(r.key);
    for (const k of p.chair_tags ?? []) if (keys.includes(k)) s.add(k);
    for (const k of [...s]) { const par = parentOf.get(k); if (par) s.add(par); }
    return s;
  };
}
