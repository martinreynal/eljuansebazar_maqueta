"use client";
import { HomeHero } from "./HomeHero";
import { GroupShape } from "./GroupShape";
import { CategoryIcon } from "./CategoryIcon";
import { GeoMark } from "./Geo";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownUp, ArrowRight, Check, ChevronDown, FileDown, Filter, Search, SearchX, X } from "lucide-react";
import { AVAILABILITY, inCategory, money, priceShown, waLink } from "@/lib/format";
/* eslint-disable @next/next/no-img-element */
import { track } from "@/lib/track";
import { SHOW_3D } from "@/lib/features";
import { mediaUrl } from "@/lib/env";
import { GROUPS, groupByKey, groupHref, groupOf } from "@/lib/groups";
import type { Availability, Category, CategoryGroup, Product, Settings } from "@/lib/types";
import { ProductGrid } from "./ProductCard";
import { WaLink } from "./WaLink";
import { defaultCompare, matsOf, norm } from "@/lib/product-order";
import { buildIndex, matches, relevance, skuQuery } from "@/lib/product-search";
import { SUBNAVS } from "@/lib/subnav";

/** Tipo de producto, deducido del nombre. */
const TYPES: [string, RegExp][] = [
  ["Vasos", /\bvasos?\b/], ["Copas", /\bcopas?\b/], ["Tazas y mugs", /\b(tazas?|mugs?|pocillos?)\b/],
  ["Bases y tapas de mesa", /^(base|tapa) \S+$/], ["Sillas", /^silla\b/], ["Sillones y sofás", /^(sillon|sofa)/], ["Banquetas", /^(banqueta|banquito)/], ["Mesas", /^mesa\b/],
  ["Boxes y bancos", /^box\b/], ["Reposeras y camastros", /^(reposera|camastro|daybed)/],
  ["Cubiertos y cuchillos", /^(cubiertos|cuchillo|tenedor|cuchara|cucharita|trinche|pinza)/],
  ["Platos", /^(plato|platito)/], ["Bowls", /^(bowl|bol)\b/], ["Teteras", /^tetera/], ["Bandejas y bases", /^(bandeja|base)\b/],
  ["Palitos", /^(palitos|apoya)/], ["Sets de vajilla", /^(set|vajilla|coleccion|linea|gres)\b/],
];
const typeOf = (p: Product) => { const n = norm(p.name); return TYPES.find(([, r]) => r.test(n))?.[0] ?? "Otros"; };

/** Color o tono, según el nombre y la descripción. */
const COLORS: [string, RegExp][] = [
  ["Blanco", /\bblanc/], ["Negro", /\bnegr/], ["Gris", /\bgris|granito|plata/], ["Beige y arena", /beige|arena|crema|crudo|nude|marfil/],
  ["Marrón y madera", /marron|madera natural|suela|chocolate|cafe|miel|nogal/], ["Azul", /\bazul|celeste|petroleo|marino/], ["Verde", /\bverde|oliva/],
  ["Rojo y bordó", /\broj|bordo|terracota|carmin/], ["Naranja y mostaza", /naranja|mostaza|amarill|ocre/], ["Rosa y violeta", /\brosa|violeta|lila/], ["Dorado", /dorad/],
  ["Transparente", /transparent/],
];
const colorsOf = (p: Product) => { const t = norm(`${p.name} ${p.description.split(".").slice(0, 2).join(" ")}`); return COLORS.filter(([, r]) => r.test(t)).map(([c]) => c); };

/** Menú desplegable de filtro con casillas (en celular se abre como panel inferior). */
function FilterMenu({ label, options, value, onChange, more = false }: { label: string; options: [string, number][]; value: string[]; onChange: (v: string[]) => void; more?: boolean }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  const n = value.length;
  return (
    <div className={`fdd ${open ? "open" : ""} ${more ? "fdd-more" : ""}`} ref={ref}>
      <button type="button" className={`fdd-btn ${n ? "on" : ""}`} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span>{more && <Filter aria-hidden />}{label}{n ? <b>{n}</b> : null}</span>{!more && <ChevronDown aria-hidden />}
      </button>
      {open && (
        <div className="fdd-menu" role="listbox" aria-multiselectable aria-label={label}>
          <div className="fdd-h"><span>{label}</span><button type="button" className="icon-btn" aria-label="Cerrar" onClick={() => setOpen(false)}><X /></button></div>
          <div className="fdd-list">
            {options.map(([o, c]) => (
              <label key={o} className="fdd-opt">
                <input type="checkbox" checked={value.includes(o)} onChange={() => onChange(value.includes(o) ? value.filter((x) => x !== o) : [...value, o])} />
                <span className="fdd-box">{value.includes(o) && <Check />}</span>
                <span className="fdd-l">{o}</span><em>{c}</em>
              </label>
            ))}
          </div>
          <div className="fdd-f">
            <button type="button" className="link-btn" onClick={() => onChange([])} disabled={!n}>Limpiar</button>
            <button type="button" className="btn btn-cta btn-sm" onClick={() => setOpen(false)}>Listo</button>
          </div>
        </div>
      )}
    </div>
  );
}

type Props = { products: Product[]; categories: Category[]; settings: Settings; base: string; preset?: string; group?: CategoryGroup; title: string; home?: boolean };
// Al volver atrás (popstate) el catálogo recupera cuántos productos mostraba y la posición de scroll
let lastPop = 0;
if (typeof window !== "undefined") window.addEventListener("popstate", () => { lastPop = Date.now(); });
const SCROLL_KEY = (url: string) => `saggio:cat:${url}`;
/** Tarjetas de grupo del catálogo (fotos en public/catalogo-grupos, 1600×800). */
const GROUP_CARDS: { key: CategoryGroup; name: string; line: string; img: string; pos: string; tone: "forest" | "terra" }[] = [
  { key: "mobiliario", name: "Mobiliario", line: "Muebles para restaurantes, hoteles y más", img: "/catalogo-grupos/mobiliario.jpg", pos: "50% 55%", tone: "terra" },
  { key: "bazar", name: "Bazar", line: "Vajilla, cristalería y equipamiento profesional", img: "/catalogo-grupos/bazar.jpg", pos: "45% 60%", tone: "forest" },
];
const AV_FILTERS: Availability[] = ["disponible", "consultar", "sin_stock"];

/** Categorías con foto preparada (public/categorias). */
/** Archivo de portada cuando difiere del slug (versiones nuevas). */
const COVER_FILE: Record<string, string> = { sets: "sets-3", cafe: "cafe-2", vajilla: "vajilla-blanca", "sofas-y-lounge": "sofas", "camas-y-cabeceras": "camas", "mesas-de-luz-y-auxiliares": "mesas-de-luz", "armarios-y-almacenamiento": "armarios" };
const CATEGORY_IMG = new Set(["vajilla", "platos", "bowls", "fuentes-y-bandejas", "servicio", "decoracion-y-presentacion", "vajilla-blanca", "vajilla-decorada", "platos-y-bowls", "vajilla-oriental", "cubiertos", "cristaleria", "cafe", "sofas-y-lounge", "banquetas", "mesas", "sets", "camas-y-cabeceras", "mesas-de-luz-y-auxiliares", "armarios-y-almacenamiento"]);

export function CatalogClient({ products, categories, settings, base, preset, group, title, home = false }: Props) {
  const params = useSearchParams();
  const pathname = usePathname();
  const q = params.get("q") ?? "";
  // ?cat=slug1,slug2 preselecciona categorías (accesos de la portada)
  const idsOf = (g: CategoryGroup) => categories.filter((c) => groupOf(c) === g).map((c) => c.id);
  // El grupo (?g=) y las categorías (?cat=) viven también en la URL para que "atrás" vuelva al mismo lugar
  const gParam = params.get("g");
  const urlGroup = gParam === "bazar" || gParam === "mobiliario" || gParam === "todo" ? (gParam as CategoryGroup | "todo") : null;
  const urlSlugs = (params.get("cat") ?? "").split(",").filter(Boolean);
  const defCats = preset ? [preset] : group ? idsOf(group) : [];
  const groupFromCats = (ids: string[]): CategoryGroup | "todo" => {
    const gs = new Set(categories.filter((c) => ids.includes(c.id)).map((c) => groupOf(c)));
    return ids.length && gs.size === 1 ? ([...gs][0] ?? "todo") : "todo";
  };
  const defGroup: CategoryGroup | "todo" = group ?? groupFromCats(defCats);
  const [cats, setCats] = useState<string[]>(() => {
    if (urlSlugs.length) return categories.filter((c) => urlSlugs.includes(c.slug)).map((c) => c.id);
    if (urlGroup) return urlGroup === "todo" ? [] : idsOf(urlGroup);
    return defCats;
  });
  // Grupo visible en el carrusel (Bazar / Mobiliario / todo)
  // true cuando el usuario eligió subcategorías a mano (aunque sean todas las del grupo)
  const [explicit, setExplicit] = useState(() => !!preset || urlSlugs.length > 0);
  const [railGroup, setRailGroup] = useState<CategoryGroup | "todo">(() => urlGroup ?? (urlSlugs.length ? groupFromCats(cats) : defGroup));
  const [avail, setAvail] = useState<Availability[]>([]);
  const [types, setTypes] = useState<string[]>([]);
  const [mats, setMats] = useState<string[]>([]);
  const [colors, setColors] = useState<string[]>([]);
  const [extra, setExtra] = useState<string[]>([]);
  const railRef = useRef<HTMLDivElement>(null);
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [sort, setSort] = useState("material");
  // Navegación por tipo (Sillas, Vajilla): tarjetas con foto cuando esa categoría es la única elegida (?tipo=), combinable con los filtros
  const catSlug = useMemo(() => { const m = new Map(categories.map((c) => [c.id, c.slug])); return (p: Product) => m.get(p.category_id ?? ""); }, [categories]);
  const subCat = cats.length === 1 ? categories.find((c) => c.id === cats[0] && SUBNAVS[c.slug]) : undefined;
  const subNav = subCat ? SUBNAVS[subCat.slug] : null;
  const chairMode = !!subNav;
  const [chairType, setChairType] = useState<string | null>(() => params.get("tipo"));
  const chairTypes = useMemo(() => new Map(products.map((p) => [p.id, subNav && subNav.member(p, catSlug(p)) ? subNav.typesOf(p, catSlug(p)) : null])), [products, catSlug, subNav]);
  const activeChair = subNav && chairType && subNav.types.some((t) => t.key === chairType) ? chairType : null;
  // Subcategorías de primer nivel (tarjetas) y, si la elegida tiene hijas, el segundo nivel (botones)
  const topTypes = subNav ? subNav.types.filter((t) => !t.parent) : [];
  const activeTop = activeChair ? (subNav?.types.find((t) => t.key === activeChair)?.parent ?? activeChair) : null;
  const subTypes = subNav && activeTop ? subNav.types.filter((t) => t.parent === activeTop) : [];
  const ctx = { settings, base, categories };

  useEffect(() => {
    if (preset) {
      const c = categories.find((x) => x.id === preset);
      if (c && !c.is_offers) track("category_view", { category_id: c.id });
    }
  }, [preset, categories]);
  const mounted = useRef(false);

  // Grupo y categorías → URL (sin agregar entradas al historial)
  useEffect(() => {
    if (!mounted.current) return;
    const sp = new URLSearchParams(window.location.search);
    const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
    if (railGroup === defGroup) sp.delete("g"); else sp.set("g", railGroup);
    if (same(cats, defCats) || (railGroup !== "todo" && same(cats, idsOf(railGroup)))) sp.delete("cat");
    else sp.set("cat", categories.filter((c) => cats.includes(c.id)).map((c) => c.slug).join(","));
    if (activeChair) sp.set("tipo", activeChair); else sp.delete("tipo");
    const url = `${pathname}${sp.toString() ? `?${sp}` : ""}`;
    // replaceState (y no router.replace): cambia la dirección sin volver a pedir la página al servidor,
    // que a veces mostraba el esqueleto de carga un instante y hacía saltar la página hacia arriba.
    if (url !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(null, "", url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [railGroup, cats, activeChair]);

  // Posición de scroll guardada por URL (se muestran todos los productos, sin «Cargar más»)
  const [restoreY, setRestoreY] = useState<number | null>(null);
  useEffect(() => {
    if (Date.now() - lastPop < 4000) {
      try {
        const saved = JSON.parse(sessionStorage.getItem(SCROLL_KEY(window.location.pathname + window.location.search)) ?? "null");
        if (saved) setRestoreY(saved.y || 0);
      } catch { /* sin almacenamiento disponible */ }
    } else if (preset && categories.some((c) => c.id === preset && !c.is_offers)) {
      // Entrando a una categoría (por ejemplo desde el menú): ir directo a los productos
      const go = () => {
        const el = (document.querySelector(".chair-nav") ?? document.querySelector(".fbar"));
        if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 96, behavior: "smooth" });
      };
      requestAnimationFrame(() => setTimeout(go, 120));
    } else if (home && (group || (urlGroup && urlGroup !== "todo"))) {
      // Entrando a Bazar o Mobiliario: ir a sus categorías
      const go = () => {
        const el = document.querySelector(".cat-rail");
        const hdr = document.querySelector(".hdr")?.getBoundingClientRect().height ?? 84;
        if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - hdr, behavior: "smooth" });
      };
      requestAnimationFrame(() => setTimeout(go, 700));
    }
    mounted.current = true;
  }, []);
  useEffect(() => {
    if (restoreY === null) return;
    let n = 0;
    const tick = () => { window.scrollTo(0, restoreY); if (++n < 6 && Math.abs(window.scrollY - restoreY) > 4) requestAnimationFrame(tick); else setRestoreY(null); };
    requestAnimationFrame(() => requestAnimationFrame(tick));
  }, [restoreY]);
  useEffect(() => {
    let raf = 0;
    const save = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        try { sessionStorage.setItem(SCROLL_KEY(window.location.pathname + window.location.search), JSON.stringify({ y: window.scrollY })); } catch { /* ignorar */ }
      });
    };
    save();
    window.addEventListener("scroll", save, { passive: true });
    return () => { window.removeEventListener("scroll", save); cancelAnimationFrame(raf); };
  }, []);
  // El buscador del encabezado busca en todo el catálogo: suelta las categorías elegidas
  useEffect(() => {
    const all = () => { setCats([]); setExplicit(false); setRailGroup("todo"); };
    window.addEventListener("ejb:search-all", all);
    return () => window.removeEventListener("ejb:search-all", all);
  }, []);
  // Datos derivados para los filtros (tipo, material, color)
  const meta = useMemo(() => new Map(products.map((p) => [p.id, { type: typeOf(p), mats: matsOf(p), colors: colorsOf(p) }])), [products]);
  const sIdx = useMemo(() => buildIndex(products, categories), [products, categories]);

  const setQ = (v: string) => {
    const sp = new URLSearchParams(params.toString());
    if (v) sp.set("q", v); else sp.delete("q");
    window.history.replaceState(null, "", `${pathname}${sp.toString() ? `?${sp}` : ""}`);
  };

  const results = useMemo(() => {
    const qq = q.trim();
    // Si se busca un código exacto (ej.: «CER-02» o «cer02»), se muestra solo ese producto
    const sk = skuQuery(qq);
    const exactHit = sk ? products.find((p) => sIdx.get(p.id)?.sku === sk) : undefined;
    const lo = parseInt(min.replace(/\D/g, "")) || 0;
    const hi = parseInt(max.replace(/\D/g, "")) || 0;
    const sel = categories.filter((c) => cats.includes(c.id));
    const r = products.filter((p) => {
      if (exactHit) return p.id === exactHit.id;
      if (qq && !matches(sIdx, p, qq)) return false;
      if (chairMode) {
        // Sillas: todas las sillas (también las de exterior) y, si se eligió un tipo, solo las de ese tipo
        const t = chairTypes.get(p.id);
        if (!t || (activeChair && !t.has(activeChair))) return false;
      } else if (sel.length && !sel.some((c) => inCategory(p, c))) return false;
      if (avail.length && !avail.includes(p.availability)) return false;
      const m = meta.get(p.id)!;
      if (types.length && !types.includes(m.type)) return false;
      if (mats.length && !mats.some((x) => m.mats.includes(x))) return false;
      if (colors.length && !colors.some((x) => m.colors.includes(x))) return false;
      if (extra.includes("Ofertas") && p.tag !== "oferta") return false;
      if (extra.includes("Con vista 3D") && !p.model_url) return false;
      if ((lo || hi) && settings.show_prices) {
        if (!priceShown(p, settings)) return false;
        if (lo && p.price! < lo) return false;
        if (hi && p.price! > hi) return false;
      }
      return true;
    });
    const cmp = (a: Product, b: Product) =>
      sort === "nombre" ? a.name.localeCompare(b.name, "es")
      : sort === "precio-asc" ? (a.price ?? 0) - (b.price ?? 0)
      : sort === "precio-desc" ? (b.price ?? 0) - (a.price ?? 0)
      : sort === "material"
        // Con búsqueda: lo más relevante primero (lo que lo dice en el nombre antes que en la descripción).
        // Después, el orden manual del panel (Orden de visualización) y, para el resto, por tipo, material y lo más nuevo primero
        ? (qq ? relevance(sIdx, b, qq) - relevance(sIdx, a, qq) : 0) || defaultCompare(a, b, (p) => meta.get(p.id)?.mats ?? [])
      : b.created_at.localeCompare(a.created_at);
    r.sort(cmp);
    return r;
  }, [products, categories, settings, q, cats, avail, min, max, sort, meta, sIdx, types, mats, colors, extra, chairMode, chairTypes, activeChair]);
  // Cuántos resultados habría buscando en todo el catálogo (para ofrecerlo cuando la categoría elegida no tiene ninguno)
  const globalHits = useMemo(() => (q.trim() ? products.filter((p) => matches(sIdx, p, q.trim())).length : 0), [products, sIdx, q]);

  // Opciones con cantidad, calculadas sobre lo que queda con el resto de los filtros (categoría y búsqueda)
  const pool = useMemo(() => {
    const sel = categories.filter((c) => cats.includes(c.id));
    if (chairMode) return products.filter((p) => { const t = chairTypes.get(p.id); return !!t && (!activeChair || t.has(activeChair)); });
    return products.filter((p) => !sel.length || sel.some((c) => inCategory(p, c)));
  }, [products, categories, cats, chairMode, chairTypes, activeChair]);
  const count = (get: (p: Product) => string[]) => {
    const m = new Map<string, number>();
    for (const p of pool) for (const k of get(p)) m.set(k, (m.get(k) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  const typeOpts = count((p) => [meta.get(p.id)!.type]);
  const matOpts = count((p) => meta.get(p.id)!.mats);
  const colorOpts = count((p) => meta.get(p.id)!.colors);
  const availOpts: [string, number][] = AV_FILTERS.map((a) => [AVAILABILITY[a], pool.filter((p) => p.availability === a).length] as [string, number]).filter(([, n]) => n > 0);
  const extraOpts: [string, number][] = ([...(SHOW_3D ? [["Con vista 3D", pool.filter((p) => p.model_url).length]] : []), ["Ofertas", pool.filter((p) => p.tag === "oferta").length]] as [string, number][]).filter(([, n]) => n > 0);
  // Vajilla y otras secciones con bloques: el listado se parte por tipo, en el orden de las tarjetas
  const blocks = useMemo(() => {
    if (!subNav?.blocks) return null;
    const keys = activeChair ? [activeChair] : subNav.types.map((t) => t.key);
    const out = keys.map((k) => ({ key: k, label: subNav.types.find((t) => t.key === k)!.label, items: results.filter((p) => (activeChair ? chairTypes.get(p.id)?.has(k) : [...(chairTypes.get(p.id) ?? [])][0] === k)) })).filter((b) => b.items.length);
    const rest = activeChair ? [] : results.filter((p) => !(chairTypes.get(p.id)?.size));
    return rest.length ? [...out, { key: "otros", label: "Otros", items: rest }] : out;
  }, [subNav, activeChair, results, chairTypes]);
  // Categorías elegidas que todavía no tienen productos (se muestran igual, con un aviso)
  const emptyCats = categories.filter((c) => cats.includes(c.id) && !products.some((p) => inCategory(p, c)));
  const catTiles = categories.filter((c) => !c.is_offers && (railGroup === "todo" || groupOf(c) === railGroup));
  const pickGroup = (g: CategoryGroup | "todo") => {
    setRailGroup(g); setCats(g === "todo" ? [] : idsOf(g)); setExplicit(false); railRef.current?.scrollTo({ left: 0 });
    // Sin grupo elegido los filtros quedan ocultos: se limpian para que no sigan aplicándose
    if (g === "todo") { setAvail([]); setTypes([]); setMats([]); setColors([]); setExtra([]); setMin(""); setMax(""); }
  };
  const allIds = categories.filter((c) => !c.is_offers).map((c) => c.id);
  const pickGroupHome = (g: CategoryGroup | "todo") => {
    pickGroup(g);
    if (g !== "todo") setTimeout(() => {
      const el = railRef.current; if (!el) return;
      const hdr = document.querySelector(".hdr")?.getBoundingClientRect().height ?? 84;
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - hdr, behavior: "smooth" });
    }, 60);
  };
  // Filtros visibles solo con un grupo elegido (o en búsquedas y en Ofertas)
  // Productos y filtros solo con una subcategoría elegida (o en búsquedas, Ofertas y páginas de subcategoría)
  const fullGroup = GROUPS.find((g) => { const ids = idsOf(g.key); return ids.length > 0 && ids.length === cats.length && ids.every((i) => cats.includes(i)); });
  const subPicked = cats.length > 0 && (explicit || !fullGroup);
  const showFilters = subPicked || !!q || !!preset;
  const pickCat = (id: string) => {
    // Selección múltiple: cada toque suma o quita la subcategoría
    const base = subPicked ? cats : [];
    const adding = !base.includes(id);
    const next = adding ? [...base, id] : base.filter((x) => x !== id);
    if (next.length) { setCats(next); setExplicit(true); }
    else { setCats(railGroup === "todo" ? [] : idsOf(railGroup)); setExplicit(false); }
    const c = categories.find((x) => x.id === id);
    if (adding && c && !c.is_offers) track("category_view", { category_id: c.id });
    // Al elegir la primera subcategoría, bajar suavemente hasta los productos
    if (adding && base.length === 0) {
      setTimeout(() => {
        const el = (document.querySelector(".chair-nav") ?? document.querySelector(".fbar"));
        // Solo hacia abajo: si los productos ya están a la vista o más arriba, no mover la página
        const top = el ? el.getBoundingClientRect().top : 0;
        if (el && top > 120) window.scrollTo({ top: top + window.scrollY - 96, behavior: "smooth" });
      }, 80);
    }
  };

  const chips: { label: string; clear: () => void }[] = [
    ...(q ? [{ label: `“${q}”`, clear: () => setQ("") }] : []),
    ...(cats.length === allIds.length && allIds.length > 1 ? [{ label: "Todo el catálogo", clear: () => pickGroup("todo") }] : fullGroup && !explicit ? [{ label: fullGroup.name, clear: () => pickGroup("todo") }] : cats.map((id) => ({ label: categories.find((c) => c.id === id)?.name ?? id, clear: () => pickCat(id) }))),
    ...(activeChair && subNav ? [{ label: subNav.types.find((t) => t.key === activeChair)!.label, clear: () => setChairType(null) }] : []),
    ...avail.map((a) => ({ label: AVAILABILITY[a], clear: () => setAvail((v) => v.filter((x) => x !== a)) })),
    ...types.map((t) => ({ label: t, clear: () => setTypes((v) => v.filter((x) => x !== t)) })),
    ...mats.map((t) => ({ label: t, clear: () => setMats((v) => v.filter((x) => x !== t)) })),
    ...colors.map((t) => ({ label: t, clear: () => setColors((v) => v.filter((x) => x !== t)) })),
    ...extra.map((t) => ({ label: t, clear: () => setExtra((v) => v.filter((x) => x !== t)) })),
    ...(min ? [{ label: `Desde ${money(+min.replace(/\D/g, "") || 0)}`, clear: () => setMin("") }] : []),
    ...(max ? [{ label: `Hasta ${money(+max.replace(/\D/g, "") || 0)}`, clear: () => setMax("") }] : []),
  ];
  // Con bloques (Vajilla) no se muestran la categoría ni el tipo como etiquetas: ya están en el título y en las tarjetas
  const extraChips = chips.filter((c) => c.label !== subCat?.name && !subNav?.types.some((t) => t.label === c.label));
  const clearAll = () => { setCats([]); setExplicit(false); setRailGroup("todo"); setAvail([]); setTypes([]); setMats([]); setColors([]); setExtra([]); setMin(""); setMax(""); setChairType(null); if (q) setQ(""); };

  const catCover = (c: Category) => (CATEGORY_IMG.has(c.slug) ? `/categorias/${COVER_FILE[c.slug] ?? c.slug}.jpg` : mediaUrl(c.image_path) ?? mediaUrl(products.find((p) => inCategory(p, c))?.images[0]));
  const presetCat = preset ? categories.find((c) => c.id === preset) : undefined;
  const presetGroup = presetCat ? groupByKey(groupOf(presetCat) ?? "") : undefined;
  const crumbs = preset
    ? [["Catálogo", "/catalogo"], ...(presetGroup ? [[presetGroup.name, groupHref(presetGroup.key)]] : []), [title, ""]]
    : group ? [["Catálogo", "/catalogo"], [title, ""]] : [["Catálogo", "/catalogo"], [q ? "Búsqueda" : "Todos los productos", ""]];

  return (
    <div className="wrap">
      {home ? (
        <HomeHero group={railGroup} onGroup={pickGroupHome} />
      ) : (<>
      <nav className="crumbs only-d" aria-label="Ruta de navegación">
        {crumbs.map(([t, h], i) => (h ? <span key={i} style={{ display: "contents" }}><Link href={h}>{t}</Link><span aria-hidden>›</span></span> : <span key={i} aria-current="page">{t}</span>))}
      </nav>
      <div className="cat-title">
        <h1 className="page-title">{title}</h1>
        <a className="btn btn-ghost btn-sm only-d" href="/catalogo.pdf" target="_blank" rel="noopener"><FileDown />Descargar catálogo en PDF</a>
      </div>
      {/* Grupos: Mobiliario / Bazar (al elegir uno aparecen sus subcategorías) */}
      <div className={`ch-banners compact${railGroup !== "todo" ? " picked" : ""}`} role="tablist" aria-label="Grupos de categorías">
        {GROUP_CARDS.map((g) => {
          const on = railGroup === g.key;
          return (
            <button key={g.key} type="button" role="tab" aria-selected={on} className={`ch-banner ${g.tone}${on ? " on" : ""}`} onClick={() => pickGroup(on ? "todo" : g.key)}>
              <img className="ch-banner-img" src={g.img} alt="" loading="eager" decoding="async" style={{ objectPosition: g.pos }} />
              <GroupShape group={g.key} />
              <span className="ch-banner-t">
                <b>{g.name}</b>
                <i aria-hidden />
                <small>{g.line}</small>
                <span className="ch-go" aria-hidden>{on ? <Check /> : <ArrowRight />}</span>
              </span>
            </button>
          );
        })}
      </div>
      </>)}
      {railGroup !== "todo" && (
        <div className={`ch-group ${railGroup} cat-rail`} ref={railRef}>
          <ul className="ch-tiles" role="group" aria-label="Categorías (podés elegir varias)" style={{ ["--n" as string]: catTiles.length }}>
            {catTiles.map((c) => {
              const on = subPicked && cats.includes(c.id);
              return (
                <li key={c.id}>
                  <button type="button" aria-pressed={on} className={`ch-tile${on ? " on" : ""}`} onClick={() => pickCat(c.id)}>
                    <CategoryIcon slug={c.slug} group={railGroup} />
                    <span>{c.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Barra de búsqueda y filtros */}
      {subNav && subCat && (
        <section className="chair-nav" aria-label={`Tipos de ${subCat.name.toLowerCase()}`}>
          <div className="chair-nav-head">
            <GeoMark className="only-d" />
            <h2>{subCat.name}</h2>
            <p>{subNav.line}</p>
          </div>
          <div className={`chair-nav-row${topTypes.length > 8 ? " many" : ""}`} role="radiogroup" aria-label={`Tipo de ${subCat.name.toLowerCase()}`} style={{ ["--n" as string]: topTypes.length + 1 }}>
            {[{ key: null as string | null, label: subNav.allLabel, img: catCover(subCat), n: 1 }, ...topTypes.map((t) => {
              const list = products.filter((p) => chairTypes.get(p.id)?.has(t.key));
              const pick = list.find((p) => p.sku === t.rep) ?? list[0];
              return { key: t.key as string | null, label: t.label, img: mediaUrl(pick?.images[0]), n: list.length };
            })].filter((t) => t.n || subNav.showEmpty).map((t) => {
              const on = activeChair === t.key || (!!t.key && activeTop === t.key);
              return (
                <button key={t.key ?? "todas"} type="button" role="radio" aria-checked={on} className={`chair-card${on ? " on" : ""}`} onClick={() => setChairType(t.key)}>
                  <span className="chair-card-ph">{t.img ? <img src={t.img} alt="" loading="lazy" decoding="async" /> : <span className="crail-soon">Próximamente</span>}</span>
                  <span className="chair-card-n">{t.label}</span>
                </button>
              );
            })}
          </div>
          {/* Segundo nivel (p. ej. Tazas → espresso, café, capuccino…): aparece al elegir la subcategoría madre */}
          {activeTop && subTypes.length > 0 && (
            <div className="chair-sub" role="radiogroup" aria-label={`Tipos de ${subNav.types.find((t) => t.key === activeTop)!.label.toLowerCase()}`}>
              {[{ key: activeTop, label: `Todas las ${subNav.types.find((t) => t.key === activeTop)!.label.toLowerCase()}` }, ...subTypes].map((t) => {
                const n = products.filter((p) => chairTypes.get(p.id)?.has(t.key)).length;
                const on = activeChair === t.key;
                return (
                  <button key={t.key} type="button" role="radio" aria-checked={on} className={`chair-sub-chip${on ? " on" : ""}${n ? "" : " empty"}`} onClick={() => setChairType(t.key)}>
                    {t.label}<small>{n || "Próximamente"}</small>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {showFilters && <div className="fbar" id="cat-results">
        <form className="fbar-search" role="search" onSubmit={(e) => { e.preventDefault(); (e.currentTarget.querySelector("input") as HTMLInputElement)?.blur(); }}>
          <Search aria-hidden />
          <input id="cat-q" type="search" placeholder="Buscar producto…" aria-label="Buscar por nombre o código de producto" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
        </form>
        <span className="fbar-sep" aria-hidden />
        <div className="fbar-menus">
          <FilterMenu label="Tipo de producto" options={typeOpts} value={types} onChange={setTypes} />
          <FilterMenu label="Material" options={matOpts} value={mats} onChange={setMats} />
          <FilterMenu label="Color" options={colorOpts} value={colors} onChange={setColors} />
          <FilterMenu label="Disponibilidad" options={availOpts} value={avail.map((a) => AVAILABILITY[a])} onChange={(v) => setAvail(AV_FILTERS.filter((a) => v.includes(AVAILABILITY[a])))} />
          <FilterMenu label="Más filtros" options={extraOpts.length ? extraOpts : [["Ofertas", 0]]} value={extra} onChange={setExtra} more />
        </div>
      </div>}

      {!showFilters && !home && (
        <div className="cat-pick-hint">
          {railGroup === "todo"
            ? <p>Elegí <b>Mobiliario</b> o <b>Bazar</b> para ver sus categorías.</p>
            : <p>Elegí una categoría para ver los productos.</p>}
        </div>
      )}
      {showFilters && <div className={`fmeta${blocks ? " fmeta-blocks" : ""}`}>
        {blocks ? (
          // Vajilla: en lugar de «Filtros activos», el título del primer bloque (los demás filtros siguen como etiquetas chicas)
          <div className="fmeta-chips">
            <h2 className="vblock-h">{blocks[0] ? `${blocks[0].label}:` : subNav!.allLabel}</h2>
            {extraChips.map((c) => <button key={c.label} className="chip" onClick={c.clear} aria-label={`Quitar filtro ${c.label}`}>{c.label}<X /></button>)}
          </div>
        ) : (
        <div className="fmeta-chips">
          {showFilters && chips.length > 0 && <span className="fmeta-l">Filtros activos:</span>}
          {showFilters && chips.map((c) => <button key={c.label} className="chip" onClick={c.clear} aria-label={`Quitar filtro ${c.label}`}>{c.label}<X /></button>)}
          {showFilters && chips.length > 0 && <button className="fmeta-clear" onClick={clearAll}>Limpiar filtros</button>}
        </div>
        )}
        <div className="fmeta-r">
          <span className="fmeta-n"><b>{results.length}</b> producto{results.length === 1 ? "" : "s"}</span>
          <span className="fbar-sep" aria-hidden />
          <label className="fsort">
            <ArrowDownUp aria-hidden />
            <span className="only-d">Ordenar por:</span>
            <select aria-label="Ordenar por" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="material">Material</option>
              <option value="novedades">Novedades</option>
              <option value="nombre">Nombre A–Z</option>
              {settings.show_prices && <option value="precio-asc">Menor precio</option>}
              {settings.show_prices && <option value="precio-desc">Mayor precio</option>}
            </select>
            <ChevronDown aria-hidden />
          </label>
        </div>
      </div>}

      {showFilters && <div className="cat-full">
          {results.length && blocks ? (
            // Bloques consecutivos con título (Platos, Platos pequeños, Bowls y cuencos…)
            blocks.map((b, i) => (
              <section key={b.key} className="vblock" aria-label={b.label}>
                {i > 0 && <h2 className="vblock-h">{b.label}:</h2>}
                <ProductGrid products={b.items} ctx={ctx} priorityFirst={i === 0 ? 4 : 0} cols={cats.length === 1 ? categories.find((c) => c.id === cats[0])?.grid_cols : null} />
              </section>
            ))
          ) : results.length ? (
            <ProductGrid products={results} ctx={ctx} priorityFirst={4} cols={cats.length === 1 ? categories.find((c) => c.id === cats[0])?.grid_cols : null} />
          ) : (
            <div className="empty">
              <div className="ic"><SearchX /></div>
              {emptyCats.length && !q && !chips.some((c) => !emptyCats.some((e) => e.name === c.label)) ? (
                <>
                  <h3>Estamos sumando productos a {emptyCats.map((c) => c.name).join(" y ")}</h3>
                  <p>Todavía no hay productos publicados en esta categoría. Escribinos y te contamos qué opciones tenemos disponibles.</p>
                </>
              ) : q && globalHits > 0 ? (
                <>
                  <h3>No hay “{q}” en lo que elegiste</h3>
                  <p>{`Encontramos ${globalHits} producto${globalHits === 1 ? "" : "s"} con “${q}” en otras categorías.`}</p>
                </>
              ) : (
                <>
                  <h3>No encontramos productos con esos filtros</h3>
                  <p>{q ? `Probá con otra palabra o revisá la ortografía de “${q}”. También podés consultarnos: puede que lo tengamos aunque no esté en la web.` : "Probá quitando algún filtro."}</p>
                </>
              )}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
                {q && globalHits > 0 && <button className="btn btn-dark" onClick={() => { setCats([]); setExplicit(false); setRailGroup("todo"); setAvail([]); setTypes([]); setMats([]); setColors([]); setExtra([]); setMin(""); setMax(""); }}>Ver los {globalHits} en todo el catálogo</button>}
                <button className="btn btn-ghost" onClick={clearAll}>Quitar filtros</button>
                <WaLink href={waLink(settings.whatsapp, q ? `Hola, ¿tienen ${q}?` : `Hola, quería hacer una consulta.`)} channel="general" className="btn btn-wa">Preguntar por WhatsApp</WaLink>
              </div>
            </div>
          )}
      </div>}
    </div>
  );
}
