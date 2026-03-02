import { AdminNav } from "@/components/admin/admin-nav";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { AppLink } from "@/components/ui/AppLink";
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

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<{ orderId?: string }> }) {
  const params = await searchParams;
  const highlightId = params.orderId;

  const orders = await getRepository().listRecentOrders(120);

  return (
    <div className="space-y-5">
      <header className="space-y-3 border-b border-neutral-200 pb-4">
        <h1 className="font-editorial text-4xl text-black">შეკვეთები</h1>
        <AdminNav currentPath="/admin/orders" />
      </header>

      <section className="space-y-3">
        {orders.map((order) => (
          <article
            key={order.id}
            className={`border p-4 shadow-sm ${
              highlightId === order.id ? "border-black bg-neutral-50" : "border-neutral-200 bg-white"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm text-neutral-600">{formatDate(order.created_at)}</p>
                <p className="text-base font-semibold text-black">#{order.id.slice(0, 8)}</p>
                <p className="text-sm text-black">{formatGel(Number(order.total_gel))}</p>
              </div>
              <OrderStatusBadge status={order.status} />
            </div>

            <ul className="mt-3 space-y-1 text-sm text-neutral-700">
              {order.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-2">
                  <span>{item.product.name_ka}</span>
                  <span>{item.qty} x {formatGel(Number(item.unit_price_gel))}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}

        {orders.length === 0 ? (
          <div className="border border-dashed border-neutral-300 bg-white p-8 text-sm text-neutral-600">
            შეკვეთები არ არის.
          </div>
        ) : null}
      </section>

      <AppLink href="/admin" variant="outline" tone="light">
        უკან დაბრუნება
      </AppLink>
    </div>
  );
}
