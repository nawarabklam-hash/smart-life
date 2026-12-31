import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { ProductRequestsScreen } from "@/features/admin/product-requests/screens/ProductRequestsScreen";

export const metadata: Metadata = { title: adminT("ProductRequests")("title") };

/** /admin/product-requests: products customers asked for (owner, 2026-12-30). */
export default function AdminProductRequestsPage({ searchParams }: PageProps<"/admin/product-requests">) {
  return <ProductRequestsScreen searchParams={searchParams} />;
}
