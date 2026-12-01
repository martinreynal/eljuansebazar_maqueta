"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowRight, Check, ChevronLeft, ChevronRight, ClipboardCheck, ListPlus } from "lucide-react";
import { TAGS } from "@/lib/format";
import type { Product } from "@/lib/types";
import { ProductImage } from "./ProductImage";
import { useStore } from "./store/StoreProvider";

export type ExploreItem = Pick<Product, "id" | "sku" | "slug" | "name" | "images" | "placeholder" | "tag" | "variants"> & { line: string };

function AddBtn({ p }: { p: ExploreItem }) {
  const { list, addToList, toast } = useStore();
  const inList = list.find((i) => i.sku === p.sku);
  const [flash, setFlash] = useState(false);
  return (
    <button
      type="button"
      className={`hx-add${inList ? " in" : ""}`}
      aria-label={inList ? `${p.name} está en Mi lista. Sumar una unidad` : `Agregar ${p.name} a Mi lista`}
      title={inList ? `En Mi lista (${inList.qty})` : "Agregar a Mi lista"}
      onClick={() => {
        addToList(p.sku, p.variants[0] ?? "", 1);
        setFlash(true);
        setTimeout(() => setFlash(false), 1200);
        toast(inList ? `Sumaste una unidad (${inList.qty + 1} en total)` : `${p.sku} agregado a tu lista`, ["Ver lista", "/lista"]);
      }}
    >
      {flash ? <Check /> : inList ? <ClipboardCheck /> : <ListPlus />}
    </button>
  );
}

/** Portada · «Explorá más productos»: carrusel horizontal de tarjetas con flechas y barra de desplazamiento. */
export function HomeExplore({ items }: { items: ExploreItem[] }) {
  const track = useRef<HTMLUListElement>(null);
  const [bar, setBar] = useState({ w: 1, x: 0 });
  const [edge, setEdge] = useState({ start: true, end: false });

  const sync = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const w = el.clientWidth / el.scrollWidth;
    setBar({ w, x: max > 0 ? (el.scrollLeft / max) * (1 - w) : 0 });
    setEdge({ start: el.scrollLeft < 4, end: el.scrollLeft > max - 4 });
  }, []);
  useEffect(() => {
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, [sync]);

  const go = (dir: 1 | -1) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: "smooth" });
  };
  // Clic o arrastre sobre la barra: lleva el carrusel a esa posición
  const seek = (clientX: number, rail: HTMLElement) => {
    const el = track.current;
    if (!el) return;
    const r = rail.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (clientX - r.left - (bar.w * r.width) / 2) / (r.width * (1 - bar.w))));
    el.scrollTo({ left: f * (el.scrollWidth - el.clientWidth) });
  };

  return (
    <section className="hx" aria-labelledby="hx-t">
      <div className="hx-head">
        <div>
          <span className="hx-rule" aria-hidden />
          <h2 id="hx-t">Explorá más productos</h2>
          <p>Selección curada para tus espacios, con diseño, calidad y estilo Saggio.</p>
        </div>
        <Link href="/catalogo" className="hx-all">Ver todo el catálogo <ArrowRight aria-hidden /></Link>
      </div>
      <div className="hx-stage">
        <button type="button" className="hx-arrow prev" onClick={() => go(-1)} disabled={edge.start} aria-label="Productos anteriores"><ChevronLeft /></button>
        <ul className="hx-track" ref={track} onScroll={sync}>
          {items.map((p) => (
            <li key={p.id} className="hx-card">
              <div className="hx-media">
                <Link href={`/producto/${p.slug}`} tabIndex={-1} aria-hidden className="hx-img">
                  <ProductImage p={p} label={false} sizes="(max-width: 720px) 70vw, 17vw" />
                </Link>
                {p.tag && <span className={`hx-tag hx-tag-${p.tag}`}>{TAGS[p.tag]}</span>}
                <AddBtn p={p} />
              </div>
              <div className="hx-body">
                <h3><Link href={`/producto/${p.slug}`}>{p.name}</Link></h3>
                <p>{p.line}</p>
                <Link href={`/producto/${p.slug}`} className="hx-see">Ver producto <ArrowRight aria-hidden /></Link>
              </div>
            </li>
          ))}
        </ul>
        <button type="button" className="hx-arrow next" onClick={() => go(1)} disabled={edge.end} aria-label="Más productos"><ChevronRight /></button>
      </div>
      {bar.w < 0.999 && (
        <div
          className="hx-bar"
          role="scrollbar"
          aria-controls="hx-t"
          aria-orientation="horizontal"
          aria-valuenow={Math.round((bar.x / Math.max(0.0001, 1 - bar.w)) * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
          onPointerDown={(e) => {
            const rail = e.currentTarget;
            rail.setPointerCapture(e.pointerId);
            seek(e.clientX, rail);
            const move = (ev: PointerEvent) => seek(ev.clientX, rail);
            const up = () => { rail.removeEventListener("pointermove", move); rail.removeEventListener("pointerup", up); };
            rail.addEventListener("pointermove", move);
            rail.addEventListener("pointerup", up);
          }}
        >
          <span style={{ width: `${bar.w * 100}%`, left: `${bar.x * 100}%` }} />
        </div>
      )}
    </section>
  );
}
