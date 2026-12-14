import {
  CustomerSection,
  DeliverySection,
  ItemsSection,
  NotesSection,
  OrderHeader,
  TimelineSection,
} from "../components/OrderSections";
import { ReceiptsSection } from "../components/ReceiptsSection";
import { getAdminUser } from "@/features/admin/auth/session";
import { loadOrder } from "../load-order";

/**
 * /admin/orders/{id} (SRS §6.4): everything about one order. Phones get one column in the order
 * the owner works through it; wide screens put the customer, delivery and notes on the side.
 * The header carries the actions the server allows; the notes section takes new notes.
 */
export async function OrderScreen({ params }: { params: Promise<{ id: string }> }) {
  const order = await loadOrder(params);
  const user = await getAdminUser();
  const profileHref = user?.abilities.includes("customers.view") ? `/admin/customers/${order.user_id}` : undefined;

  return (
    <div data-page="themed" className="animate-page-in space-y-5">
      <OrderHeader order={order} />
      {/*
        Each section renders once. Phones: one column in the order the owner works through it
        (customer, delivery, items, receipts, timeline, notes), set with `order-*` while both
        columns are `contents`. Wide screens: two real columns, customer, delivery and notes on the side.
      */}
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="contents lg:block lg:space-y-4">
          <div className="order-3">
            <ItemsSection order={order} />
          </div>
          <div className="order-4">
            <ReceiptsSection orderId={order.id} receipts={order.receipts} />
          </div>
          <div className="order-5">
            <TimelineSection order={order} />
          </div>
        </div>
        <div className="contents lg:block lg:space-y-4">
          <div className="order-1">
            <CustomerSection order={order} profileHref={profileHref} />
          </div>
          <div className="order-2">
            <DeliverySection order={order} />
          </div>
          <div className="order-6">
            <NotesSection order={order} />
          </div>
        </div>
      </div>
    </div>
  );
}
