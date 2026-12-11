import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { ProductsScreen } from "@/features/admin/products/screens/ProductsScreen";

export const metadata: Metadata = { title: adminT("Products")("title") };

/** /admin/products: the products list (SRS §6.5). */
export default function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  return <ProductsScreen searchParams={searchParams} />;
}
