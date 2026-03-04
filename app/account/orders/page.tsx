import { FulfillmentStatusBadge } from "@/components/orders/fulfillment-status-badge";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { AppLink } from "@/components/ui/AppLink";
import { requireAuthenticatedUser } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data/repository";
import { formatGel } from "@/lib/utils";

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("ka-GE", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

export default async function AccountOrdersPage() {
  const user = await requireAuthenticatedUser("/register");
  const orders = await getRepository().listOrdersByUser(user.id);

  return (
    <div className="space-y-5">
      <header className="border-b border-neutral-200 pb-4">
        <h1 className="font-editorial text-4xl text-black">შეკვეთები</h1>
      </header>

      {orders.length === 0 ? (
        <div className="border border-dashed border-neutral-300 bg-white p-8 text-sm text-neutral-600">
          შეკვეთები ჯერ არ გაქვს.
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <article
              key={order.id}
              className="flex flex-wrap items-center justify-between gap-3 border border-neutral-200 bg-white p-4 shadow-sm"
            >
              <div className="space-y-1">
                <p className="text-sm text-neutral-600">{formatDate(order.created_at)}</p>
                <p className="text-base font-semibold text-black">{formatGel(Number(order.total_gel))}</p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <OrderStatusBadge status={order.status} />
                <FulfillmentStatusBadge status={order.fulfillment} />
                <AppLink href={`/account/orders/${order.id}`} variant="outline" tone="light">
                  ნახვა
                </AppLink>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

