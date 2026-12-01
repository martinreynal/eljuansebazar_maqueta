import Link from "next/link";

/** Íconos lineales (caja 24 × 24, trazo de 1,5) para la barra de categorías de la portada. */
const ICONS: Record<string, React.ReactNode> = {
  vajilla: <><ellipse cx="12" cy="8" rx="8.5" ry="2.6" /><path d="M3.5 8c0 2 3.8 3.6 8.5 3.6S20.5 10 20.5 8" /><path d="M3.5 12.5c0 2 3.8 3.6 8.5 3.6s8.5-1.6 8.5-3.6" /><path d="M3.5 17c0 2 3.8 3.6 8.5 3.6s8.5-1.6 8.5-3.6" /></>,
  platos: <><circle cx="12" cy="12" r="8.75" /><circle cx="12" cy="12" r="5" /></>,
  cristaleria: <><path d="M7.5 3.5h9c.4 4.4-1.4 8-4.5 8.4C8.9 11.5 7.1 7.9 7.5 3.5Z" /><path d="M12 11.9v7.6" /><path d="M8.5 20.5h7" /></>,
  cubiertos: <><path d="M7 3v5.5a2 2 0 0 0 4 0V3" /><path d="M9 3v18" /><path d="M16.5 21V3c-2 1.6-3 4-3 7.2 0 1.6.9 2.6 3 2.8" /></>,
  cafe: <><path d="M5 9h11v4.5A4.5 4.5 0 0 1 11.5 18h-2A4.5 4.5 0 0 1 5 13.5Z" /><path d="M16 10.5h1.3a2.2 2.2 0 0 1 0 4.4H16" /><path d="M3.5 20.5h15" /><path d="M9 3.5c-.8.9-.8 1.9 0 2.8M12 3.5c-.8.9-.8 1.9 0 2.8" /></>,
  sillas: <><path d="M7.5 3.5h9v8h-9Z" /><path d="M6.5 11.5h11v2.5h-11Z" /><path d="M7.5 14v6.5M16.5 14v6.5" /></>,
  sillones: <><path d="M6.5 11V7a3 3 0 0 1 3-3h5a3 3 0 0 1 3 3v4" /><path d="M4.5 10.5a1.8 1.8 0 0 1 2 1.8v2.2h11v-2.2a1.8 1.8 0 1 1 3.5.6V17a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17v-4.4a1.9 1.9 0 0 1 1.5-2.1Z" /><path d="M6 18.5V20.5M18 18.5V20.5" /></>,
  mesas: <><path d="M3 8.5h18" /><path d="M4.5 8.5v2h15v-2" /><path d="M6.5 10.5 5.5 20M17.5 10.5l1 9.5" /></>,
  banquetas: <><ellipse cx="12" cy="5" rx="5.5" ry="1.8" /><path d="M8 6.5 6.5 20.5M16 6.5l1.5 14" /><path d="M7.3 14.5h9.4" /></>,
};

const ITEMS: { slug: string; label: string }[] = [
  { slug: "vajilla", label: "Vajilla" },
  { slug: "platos", label: "Platos" },
  { slug: "cristaleria", label: "Cristalería" },
  { slug: "cubiertos", label: "Cubiertos" },
  { slug: "cafe", label: "Café y té" },
  { slug: "sillas", label: "Sillas" },
  { slug: "sillones", label: "Sillones" },
  { slug: "mesas", label: "Mesas" },
  { slug: "banquetas", label: "Banquetas" },
];

/** Encabezado secundario de la portada: accesos directos a las categorías principales, debajo del encabezado y sobre el carrusel. */
export function HomeCatBar() {
  return (
    <nav className="hcb" aria-label="Categorías principales">
      <ul className="hcb-list">
        {ITEMS.map((it) => (
          <li key={it.slug}>
            <Link href={`/catalogo?cat=${it.slug}`} className="hcb-item">
              <svg viewBox="0 0 24 24" aria-hidden focusable="false" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{ICONS[it.slug]}</svg>
              <span>{it.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
