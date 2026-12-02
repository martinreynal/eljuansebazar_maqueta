import { SourcingTable, type SourcingRow } from "@/components/admin/SourcingTable";
import { fetchAll } from "@/lib/fetch-all";
import { getAdmin } from "@/lib/auth";
import type { Category, Product } from "@/lib/types";

export const metadata = { title: "Contracara de productos" };
export const dynamic = "force-dynamic";

/** Panel · Contracara: datos internos de compra y logística de cada producto (no se publican). */
export default async function ContracaraAdmin({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const a = await getAdmin();
  if (a.state !== "admin") return null;
  const [p, c, s] = await Promise.all([
    fetchAll(() => a.sb.from("products").select("id, sku, slug, name, images, placeholder, category_id, materials, dimensions, visible, staged, archived, archive_bin").or("archived.eq.false,archive_bin.eq.archivados").order("sku").order("id")),
    a.sb.from("categories").select("*").order("position"),
    fetchAll(() => a.sb.from("product_sourcing").select("*").order("product_id")),
  ]);
  return <SourcingTable products={(p.data ?? []) as Product[]} categories={(c.data ?? []) as Category[]} rows={(s.data ?? []) as SourcingRow[]} initialQ={typeof q === "string" ? q.slice(0, 80) : ""} />;
}
