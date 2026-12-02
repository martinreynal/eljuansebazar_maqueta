import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/ProductForm";
import { adminData, sourcingFilled } from "@/lib/admin-data";

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [{ products, categories }, filled] = await Promise.all([adminData(), sourcingFilled()]);
  const p = products.find((x) => x.id === id);
  if (!p) notFound();
  return <ProductForm key={p.id} product={p} categories={categories} filled={filled[p.id] ?? 0} />;
}
