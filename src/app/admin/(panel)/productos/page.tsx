import { ProductsTable } from "@/components/admin/ProductsTable";
import { adminData, sourcingFilled } from "@/lib/admin-data";

export default async function ProductsAdmin() {
  const [{ products, categories }, filled] = await Promise.all([adminData(), sourcingFilled()]);
  return <ProductsTable products={products} categories={categories} filled={filled} />;
}
