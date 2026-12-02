import { MeasuresSheet } from "@/components/admin/MeasuresSheet";
import { adminData } from "@/lib/admin-data";

export default async function MeasuresAdmin() {
  const { products, categories } = await adminData();
  return <MeasuresSheet products={products.filter((p) => !p.archived)} categories={categories} />;
}
