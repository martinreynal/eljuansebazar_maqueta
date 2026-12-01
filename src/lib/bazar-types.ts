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

/** Cristalería y coctelería: cuatro grupos (Vasos, Copas, Cristalería de servicio, Coctelería y bar), cada uno con su segundo nivel. */
const vaso = (t: string) => /\bvasos?\b|\bchopp/.test(t);
const copa = (t: string) => /\bcopas?\b/.test(t);
const VA = "cr-vasos", CO = "cr-copas", SE = "cr-servicio", BA = "cr-bar";
export const CRISTALERIA_TYPES: Rule[] = [
  { key: VA, label: "Vasos", test: (t) => vaso(t) },
  { key: "cr-v-agua", label: "Vasos de agua", parent: VA, test: (t) => vaso(t) && /agua|vaso de vidrio, \d|liso|altos? de vidrio transparente, 4\d\d ml/.test(t) },
  { key: "cr-v-largo", label: "Vasos de trago largo", parent: VA, test: (t) => vaso(t) && /trago largo|highball|collins|alto y angosto|vasos? altos?/.test(t) },
  { key: "cr-v-whisky", label: "Vasos de whisky", parent: VA, test: (t) => vaso(t) && /whisky|rocas|old fashioned|vasos? bajos?/.test(t) },
  { key: "cr-v-cerveza", label: "Vasos de cerveza", parent: VA, test: (t) => vaso(t) && /cerveza|\bpinta\b/.test(t) },
  { key: "cr-v-shot", label: "Vasos de shot", parent: VA, test: (t) => /\bshot|chupito|tequilero/.test(t) },
  { key: "cr-v-doble", label: "Vasos de doble pared", parent: VA, test: (t) => vaso(t) && /doble pared/.test(t) },
  { key: "cr-v-licuados", label: "Vasos para licuados", parent: VA, test: (t) => vaso(t) && /licuado|frappe|jugo|smoothie/.test(t) },
  { key: "cr-v-chopps", label: "Chopps", parent: VA, test: (t) => /\bchopp/.test(t) },
  { key: "cr-v-economica", label: "Línea económica apilables", parent: VA, test: (t) => vaso(t) && /apilable|economic/.test(t) },
  { key: CO, label: "Copas", test: (t) => copa(t) },
  { key: "cr-c-tinto", label: "Copas de vino tinto", parent: CO, test: (t) => copa(t) && /vino tinto|bordeaux|borgona|copas? de vino\b(?! blanco)/.test(t) },
  { key: "cr-c-blanco", label: "Copas de vino blanco", parent: CO, test: (t) => copa(t) && /vino blanco/.test(t) },
  { key: "cr-c-champagne", label: "Copas de champagne", parent: CO, test: (t) => copa(t) && /champagne|champan|flauta|espumante/.test(t) },
  { key: "cr-c-agua", label: "Copas de agua", parent: CO, test: (t) => /copas? de agua/.test(t) },
  { key: "cr-c-martini", label: "Copas de Martini", parent: CO, test: (t) => /martini/.test(t) },
  { key: "cr-c-gin", label: "Copas de Gin Tonic", parent: CO, test: (t) => copa(t) && /gin|balon/.test(t) },
  { key: "cr-c-cerveza", label: "Copas de cerveza", parent: CO, test: (t) => /copas? (de|para) cerveza/.test(t) },
  { key: "cr-c-coupe", label: "Copas Coupe", parent: CO, test: (t) => copa(t) && /coupe/.test(t) },
  { key: "cr-c-postre", label: "Copas de postre", parent: CO, test: (t) => /copas? (de|para) (postre|helado)/.test(t) },
  { key: SE, label: "Cristalería de servicio" },
  { key: "cr-s-jarras", label: "Jarras", parent: SE, test: (t) => /\bjarras?\b/.test(t) && !/jarra para leche/.test(t) },
  { key: "cr-s-garrafas", label: "Garrafas", parent: SE, test: (t) => /garrafa/.test(t) },
  { key: "cr-s-decantadores", label: "Decantadores", parent: SE, test: (t) => /decant/.test(t) },
  { key: "cr-s-botellas", label: "Botellas de vidrio", parent: SE, test: (t) => /botellas? de vidrio/.test(t) },
  { key: "cr-s-dispensadores", label: "Dispensadores de bebidas", parent: SE, test: (t) => /dispensador/.test(t) },
  { key: "cr-s-hieleras", label: "Hieleras de vidrio", parent: SE, test: (t) => /(hielera|cubitera) de vidrio/.test(t) },
  { key: BA, label: "Coctelería y accesorios de bar" },
  { key: "cr-b-cocteleras", label: "Cocteleras y coladores", parent: BA, test: (t) => /coctelera|colador|strainer|shaker/.test(t) },
  { key: "cr-b-medidores", label: "Medidores", parent: BA, test: (t) => /medidor|jigger/.test(t) },
  { key: "cr-b-cucharas", label: "Cucharas de bar", parent: BA, test: (t) => /cucharas? de bar/.test(t) },
  { key: "cr-b-mezcladores", label: "Vasos mezcladores", parent: BA, test: (t) => /vasos? mezclador|mixing glass/.test(t) },
  { key: "cr-b-morteros", label: "Morteros de coctelería", parent: BA, test: (t) => /mortero|muddler|majador/.test(t) },
  { key: "cr-b-dosificadores", label: "Dosificadores", parent: BA, test: (t) => /dosificador|pourer|pico vertedor/.test(t) },
  { key: "cr-b-fraperas", label: "Fraperas", parent: BA, test: (t) => /frapera|champanera|balde (de|para) hielo/.test(t) },
  { key: "cr-b-hieleras", label: "Hieleras, pinzas y palas", parent: BA, test: (t) => /(hielera|cubitera|pinzas? de hielo|palas? de hielo)/.test(t) && !/de vidrio/.test(t) },
];

/** Decoración y presentación: cuatro grupos con segundo nivel. */
const DM = "dp-mesa", PA = "dp-presentacion", EX = "dp-exhibicion", AM = "dp-accesorios";
export const DECORACION_TYPES: Rule[] = [
  { key: DM, label: "Decoración de mesa" },
  { key: "dp-m-floreros", label: "Floreros", parent: DM, test: (t) => /florero|jarron/.test(t) },
  { key: "dp-m-portavelas", label: "Portavelas", parent: DM, test: (t) => /portavela|porta velas|candelabro|candelero/.test(t) },
  { key: "dp-m-lamparas", label: "Lámparas de mesa", parent: DM, test: (t) => /lampara/.test(t) },
  { key: "dp-m-centros", label: "Centros de mesa", parent: DM, test: (t) => /centro de mesa/.test(t) },
  { key: "dp-m-anillos", label: "Anillos para servilletas", parent: DM, test: (t) => /(anillo|aro|servilletero de anillo)s? (para|de) servilleta/.test(t) },
  { key: "dp-m-individuales", label: "Individuales", parent: DM, test: (t) => /\bindividual(es)?\b|mantel individual/.test(t) },
  { key: "dp-m-bajoplatos", label: "Bajoplatos decorativos", parent: DM, test: (t) => /bajo ?plato|plato de sitio|charger/.test(t) },
  { key: "dp-m-posavasos", label: "Posavasos", parent: DM, test: (t) => /posavaso/.test(t) },
  { key: "dp-m-caminos", label: "Caminos de mesa", parent: DM, test: (t) => /camino de mesa/.test(t) },
  { key: PA, label: "Presentación de alimentos" },
  { key: "dp-p-tablas", label: "Tablas de presentación", parent: PA, test: (t) => /tabla/.test(t) && !/marmol/.test(t) },
  { key: "dp-p-pizarras", label: "Pizarras gastronómicas", parent: PA, test: (t) => /pizarra/.test(t) },
  { key: "dp-p-marmol", label: "Tablas de mármol", parent: PA, test: (t) => /tabla[^.]*marmol/.test(t) },
  { key: "dp-p-niveles", label: "Presentadores de varios niveles", parent: PA, test: (t) => /niveles|pisos|escalonad/.test(t) },
  { key: "dp-p-torteras", label: "Torteras y bases con pie", parent: PA, test: (t) => /tortera|base con pie|con pie\b/.test(t) },
  { key: "dp-p-campanas", label: "Campanas de presentación", parent: PA, test: (t) => /campana/.test(t) },
  { key: "dp-p-paneras", label: "Paneras y canastos", parent: PA, test: (t) => /panera|canasto de pan|cesta de pan/.test(t) },
  { key: "dp-p-canastos", label: "Canastos gastronómicos", parent: PA, test: (t) => /canast|cesta/.test(t) && !/pan\b/.test(t) },
  { key: "dp-p-miniaturas", label: "Miniaturas de presentación", parent: PA, test: (t) => /miniatura|mini /.test(t) },
  { key: EX, label: "Exhibición y buffet" },
  { key: "dp-e-elevadores", label: "Elevadores de buffet", parent: EX, test: (t) => /elevador|riser/.test(t) },
  { key: "dp-e-exhibidores", label: "Exhibidores gastronómicos", parent: EX, test: (t) => /exhibidor/.test(t) && !/cartel/.test(t) },
  { key: "dp-e-vitrinas", label: "Vitrinas de presentación", parent: EX, test: (t) => /vitrina/.test(t) },
  { key: "dp-e-cajones", label: "Cajones de exhibición", parent: EX, test: (t) => /cajon/.test(t) },
  { key: "dp-e-identificadores", label: "Identificadores de alimentos", parent: EX, test: (t) => /identificador|etiqueta(s)? de buffet/.test(t) },
  { key: "dp-e-portacarteles", label: "Portacarteles y exhibidores", parent: EX, test: (t) => /portacartel|porta cartel/.test(t) },
  { key: AM, label: "Accesorios de mesa" },
  { key: "dp-a-servilleteros", label: "Servilleteros", parent: AM, test: (t) => /servilletero/.test(t) },
  { key: "dp-a-aceiteras", label: "Aceiteras y vinagreras", parent: AM, test: (t) => /aceitera|vinagrera|dispenser de soja|salsera/.test(t) },
  { key: "dp-a-molinillos", label: "Molinillos", parent: AM, test: (t) => /molinillo|moledor/.test(t) },
  { key: "dp-a-saleros", label: "Saleros y pimenteros", parent: AM, test: (t) => /salero|pimentero/.test(t) },
  { key: "dp-a-organizadores", label: "Organizadores de mesa", parent: AM, test: (t) => /organizador|cubilete|apoya-?palitos/.test(t) },
  { key: "dp-a-portamenus", label: "Portamenús", parent: AM, test: (t) => /porta ?menu/.test(t) },
  { key: "dp-a-portacuentas", label: "Portacuentas", parent: AM, test: (t) => /porta ?cuenta/.test(t) },
  { key: "dp-a-numeradores", label: "Numeradores de mesa", parent: AM, test: (t) => /numerador|numero de mesa/.test(t) },
  { key: "dp-a-reserva", label: "Carteles de reserva", parent: AM, test: (t) => /reserva(do)?\b/.test(t) },
];

/** Arma un grupo con su segundo nivel a partir de [etiqueta, expresión] (las claves salen de la etiqueta). */
function group(parent: string, label: string, items: [string, RegExp][]): Rule[] {
  const slug = (s: string) => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return [{ key: parent, label }, ...items.map(([l, re]) => ({ key: `${parent}-${slug(l)}`.slice(0, 40), label: l, parent, test: (t: string) => re.test(t) }))];
}

/** Servicio y cocina profesional: seis grupos con segundo nivel. */
export const SERVICIO_TYPES: Rule[] = [
  ...group("sc-salon", "Servicio de salón", [
    ["Pinzas de servicio", /pinzas? de servicio/], ["Cucharones de servicio", /cucharon(es)? de servicio/], ["Espátulas de servicio", /espatulas? de servicio/],
    ["Carros de servicio", /carros?( de servicio)?\b/], ["Soportes para bandejas", /soporte(s)? (para|de) bandeja|portabandeja/], ["Campanas para platos", /campana/],
    ["Recogemigas", /recogemigas|recoge migas/], ["Portacubiertos", /porta ?cubiertos/],
  ]),
  ...group("sc-utensilios", "Utensilios de cocina", [
    ["Espátulas", /espatula(?! de servicio)/], ["Cucharones", /cucharon(?!es de servicio)(?! de servicio)/], ["Batidores", /batidor/], ["Espumaderas", /espumadera/],
    ["Pinzas de cocina", /pinzas? de cocina/], ["Coladores", /colador/], ["Tamices", /tamiz|tamices/], ["Ralladores", /rallador/], ["Peladores", /pelador/],
    ["Embudo y accesorios", /embudo/], ["Prensas y exprimidores", /exprimidor|prensa (de|para) (ajo|papa|pure)/], ["Morteros", /mortero/],
    ["Abrelatas", /abrelatas/], ["Tijeras de cocina", /tijera/], ["Jarras medidoras", /jarras? medidora/], ["Cucharas medidoras", /cucharas? medidora/],
  ]),
  ...group("sc-cuchilleria", "Cuchillería profesional", [
    ["Cuchillos de chef", /cuchillo[^.]*\bchef\b/], ["Cuchillos para carne", /cuchillo[^.]*(carne|asado)/], ["Cuchillos para pan", /cuchillo[^.]*\bpan\b/],
    ["Cuchillos para vegetales", /cuchillo[^.]*(vegetal|verdura|santoku|mondador|puntilla)/], ["Cuchillos deshuesadores", /deshuesador/], ["Cuchillos fileteadores", /fileteador/],
    ["Cuchillas y hachas de cocina", /cuchilla|hacha|chaira de carnicero/], ["Chairas y afiladores", /chaira|afilador/], ["Tablas de corte", /tablas? de (corte|picar)/],
    ["Juegos de cuchillos", /(juego|set) de cuchillos/],
  ]),
  ...group("sc-coccion", "Cocción y pastelería", [
    ["Ollas", /\bollas?\b/], ["Cacerolas", /cacerola/], ["Sartenes", /sarten/], ["Woks", /\bwok/], ["Bifeteras y planchas", /bifera|bifetera|plancha|grill/],
    ["Asaderas", /asadera/], ["Moldes para horno", /molde[^.]*horno|budinera|tartera/], ["Moldes para pastelería", /molde[^.]*(pasteler|torta|muffin|silicona)/],
    ["Placas de cocción", /placa/], ["Mangas pasteleras", /manga pastelera/], ["Picos de pastelería", /picos? (de|para) (pasteleria|manga)/],
    ["Palotes de amasar", /palote|rodillo de amasar/], ["Cortantes", /cortante/], ["Tapetes de silicona", /tapete|silpat/], ["Rejillas de enfriamiento", /rejilla/],
  ]),
  ...group("sc-conserva", "Conservación y almacenamiento", [
    ["Recipientes herméticos", /hermetic/], ["Contenedores gastronómicos", /contenedor(es)? gastronomic/], ["Cubetas Gastronorm", /cubeta|gastronorm(?! tapa)/],
    ["Tapas Gastronorm", /tapas? gastronorm|tapa para cubeta/], ["Dispensadores de salsas", /dispens(ador|er)[^.]*salsa/], ["Botellas dosificadoras", /botellas? dosificadora|biberon/],
    ["Organizadores de cocina", /organizador/], ["Frascos de almacenamiento", /frasco/], ["Contenedores térmicos", /contenedor(es)? termic|conservador/],
    ["Cajas de transporte gastronómico", /cajas? de transporte|caja isotermica/],
  ]),
  ...group("sc-buffet", "Buffet y servicio profesional", [
    ["Chafing dishes", /chafing|rechaud/], ["Calentadores de alimentos", /calentador/], ["Dispensadores de cereales", /dispens(ador|er)[^.]*cereal/],
    ["Dispensadores de bebidas", /dispens(ador|er)[^.]*(bebida|jugo|agua)/], ["Dispensadores de alimentos", /dispens(ador|er)[^.]*aliment/], ["Soperas térmicas", /sopera/],
    ["Termos dispensadores", /termo/], ["Baños María", /bano ?maria/], ["Estaciones de servicio", /estacion(es)? de servicio/], ["Bandejas térmicas", /bandejas? termica/],
  ]),
];

/** Camas: por medida (individual a king) y sommiers. */
export const CAMAS_TYPES: Rule[] = [
  { key: "ca-individual", label: "Individual", test: (t) => /individual|\b1 plaza|una plaza|plaza y media|\b(80|90|100) ?x ?(190|200)\b/.test(t) },
  { key: "ca-matrimonial", label: "Matrimonial", test: (t) => /matrimonial|\b2 plazas|dos plazas|\b140 ?x ?(190|200)\b/.test(t) },
  { key: "ca-queen", label: "Queen", test: (t) => /\bqueen\b|\b160 ?x ?(190|200)\b/.test(t) },
  { key: "ca-king", label: "King", test: (t) => /\bking\b|\b(180|200) ?x ?200\b/.test(t) },
  { key: "ca-sommier", label: "Sommier", test: (t) => /sommier|box ?spring/.test(t) },
];

/* ---------- Mobiliario ---------- */
const nm = (p: Product) => norm(p.name);
export const MESAS_LUZ_TYPES: Rule[] = [
  { key: "ml-luz", label: "Mesas de luz", test: (t) => /mesas? de luz|mesitas? de luz|velador/.test(t) },
  { key: "ml-auxiliares", label: "Mesas auxiliares", test: (t) => /auxiliar|ratona|mesas? de centro|lateral|arrime/.test(t) },
];
export const ARMARIOS_TYPES: Rule[] = [
  { key: "ar-armarios", label: "Armarios", test: (t) => /armario|placard|ropero/.test(t) },
  { key: "ar-comodas", label: "Cómodas", test: (t) => /comoda|cajonera/.test(t) },
  { key: "ar-vajilleros", label: "Vajilleros", test: (t) => /vajillero|aparador|bahiut|trinchante/.test(t) },
  { key: "ar-estanterias", label: "Estanterías", test: (t) => /estanter|biblioteca|repisa/.test(t) },
];
export const SILLONES_TYPES: Rule[] = [
  { key: "sl-individuales", label: "Sillones individuales", test: (t, p) => /^(sillon|butaca|poltrona)/.test(nm(p)) && !/exterior/.test(t) },
  { key: "sl-exterior", label: "Exterior", test: (t, p) => /^EXT-/i.test(p.sku ?? "") || /exterior/.test(t) },
];
export const SOFAS_TYPES: Rule[] = [
  { key: "so-sofas", label: "Sofás", test: (t, p) => /^sofa/.test(nm(p)) && !/exterior/.test(t) },
  { key: "so-modulos", label: "Módulos lounge", test: (t) => /modulo|lounge|esquinero|puff|camastro/.test(t) },
  { key: "so-exterior", label: "Exterior", test: (t, p) => /^EXT-/i.test(p.sku ?? "") || /exterior/.test(t) },
];
export const MESAS_TYPES: Rule[] = [
  { key: "me-2", label: "Mesas para 2", test: (t) => /para (2|dos)\b|\b(2|dos) (personas|comensales)|\b(60|70) ?x ?(60|70)\b/.test(t) },
  { key: "me-4", label: "Mesas para 4", test: (t) => /para (4|cuatro)\b|\b(4|cuatro) (personas|comensales)|\b(80|90) ?x ?(80|90)\b|\b120 ?x ?80\b/.test(t) },
  { key: "me-6", label: "Mesas para 6", test: (t) => /para (6|seis)\b|\b(6|seis) (personas|comensales)|\b(160|180) ?x ?(80|90)\b/.test(t) },
  { key: "me-bistro", label: "Mesas bistró", test: (t) => /bistro/.test(t) },
  { key: "me-altas", label: "Mesas altas", test: (t) => /mesas? altas?|altura (de )?barra/.test(t) },
  { key: "me-exterior", label: "Mesas de exterior", test: (t, p) => /^mesa/.test(nm(p)) && (/^EXT-/i.test(p.sku ?? "") || /exterior/.test(t)) },
  { key: "me-bases", label: "Bases", test: (_t, p) => /^base\b/.test(nm(p)) },
  { key: "me-tapas", label: "Tapas de mesa", test: (_t, p) => /^tapa\b/.test(nm(p)) },
];
