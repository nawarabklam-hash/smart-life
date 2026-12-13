import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { ProductScreen } from "@/features/admin/products/screens/ProductScreen";

export const metadata: Metadata = { title: adminT("Products")("title") };

/** /admin/products/{id}: one product (SRS §6.5). */
export default function AdminProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  return <ProductScreen params={params} searchParams={searchParams} />;
}
