import type { Metadata } from "next";
import { adminT } from "@/features/admin/i18n";
import { OrderPrintScreen } from "@/features/admin/orders/screens/OrderPrintScreen";

export const metadata: Metadata = { title: adminT("Order.print")("title") };

/** /admin/orders/{id}/print: the A5 delivery slip (SRS §6.4). */
export default function AdminOrderPrintPage({ params }: PageProps<"/admin/orders/[id]/print">) {
  return <OrderPrintScreen params={params} />;
}
