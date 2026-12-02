import type { Product } from "./types";

/** Hecho a medida: se acepta sin números («Medidas a pedido», «A medida según proyecto»). */
const MADE_TO_ORDER = /a pedido|a medida|según proyecto/i;
/** Textos de relleno que no son medidas. */
const PLACEHOLDER = /^(consultar|confirmar)\b/i;

/**
 * Un producto publicado siempre tiene que tener medidas reales: al menos un número
 * (Ø 27 cm, 45 × 52 × 82 cm, 350 ml). «Consultar medidas», «Varios tamaños» o «Queen» no cuentan.
 */
export const hasDims = (p: Pick<Product, "dimensions">) => {
  const d = (p.dimensions ?? "").trim();
  if (!d || PLACEHOLDER.test(d)) return false;
  return /\d/.test(d) || MADE_TO_ORDER.test(d);
};
export const NO_DIMS_MSG = "Cargá medidas reales (con números, por ejemplo «Ø 27 cm» o «45 × 52 × 82 cm») para que el producto se vea en la tienda, o desmarcá «Visible» para guardarlo como borrador.";
