import { notFound } from "next/navigation";
import { getAdminToken, requireAbility } from "@/features/admin/auth/session";
import {
  CustomerSection,
  DeliverySection,
  ItemsSection,
  NotesSection,
  OrderHeader,
  TimelineSection,
} from "../components/OrderSections";
import { ReceiptsSection } from "../components/ReceiptsSection";
import { getOrder } from "../services";

/**
 * /admin/orders/{id} (SRS §6.4): everything about one order. Phones get one column in the order
 * the owner works through it; wide screens put the customer, delivery and notes on the side.
 * Actions (confirm, reject receipt, advance, cancel) and writing notes come in the next step.
 */
export async function OrderScreen({ params }: { params: Promise<{ id: string }> }) {
  await requireAbility("orders.manage");
  const token = await getAdminToken();
  if (!token) return null; // requireAbility already redirected; keeps the type narrow.

  const { id: raw } = await params;
  // Ids are positive integers: anything else is not an order, without asking the API.
  if (!/^[1-9]\d{0,9}$/.test(raw)) notFound();
  const order = await getOrder(token, Number(raw));

  return (
    <div className="space-y-5">
      <OrderHeader order={order} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-4">
          <div className="space-y-4 lg:hidden">
            <CustomerSection order={order} />
            <DeliverySection order={order} />
          </div>
          <ItemsSection order={order} />
          <ReceiptsSection orderId={order.id} receipts={order.receipts} />
          <TimelineSection order={order} />
          <div className="lg:hidden">
            <NotesSection order={order} />
          </div>
        </div>
        <aside className="hidden space-y-4 lg:block">
          <CustomerSection order={order} />
          <DeliverySection order={order} />
          <NotesSection order={order} />
        </aside>
      </div>
    </div>
  );
}
