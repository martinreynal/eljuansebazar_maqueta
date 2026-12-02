import type { Product } from "./types";

/** Un producto publicado siempre tiene que tener medidas. */
export const hasDims = (p: Pick<Product, "dimensions">) => !!(p.dimensions ?? "").trim();
export const NO_DIMS_MSG = "Cargá las medidas para que el producto se vea en la tienda (o desmarcá «Visible» para guardarlo como borrador).";
