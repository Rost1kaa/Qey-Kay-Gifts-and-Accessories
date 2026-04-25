import { MessageSquareText, Package, UserCircle2 } from "lucide-react";

import { FulfillmentStatusBadge } from "@/components/orders/fulfillment-status-badge";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { AppLink } from "@/components/ui/AppLink";
import { requireAuthenticatedUser } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data/repository";
import { isPaidOrderStatus } from "@/lib/order-status";
import { formatGel } from "@/lib/utils";

export default async function AccountOverviewPage() {
  const user = await requireAuthenticatedUser("/register");
  const repository = getRepository();

  const [orders, reviews, profile] = await Promise.all([
    repository.listOrdersByUser(user.id),
    repository.listReviewsByUser(user.id),
    repository.getProfileByUserId(user.id),
  ]);

  const paidOrders = orders.filter((order) => isPaidOrderStatus(order.status));
  const totalSpent = paidOrders.reduce((acc, order) => acc + Number(order.total_gel), 0);

  return (
    <div className="space-y-6">
      <header className="border-b border-neutral-200 pb-4">
        <h1 className="font-editorial text-4xl text-black">მიმოხილვა</h1>
        <p className="mt-2 text-sm text-neutral-600">{profile?.full_name || user.email}</p>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <article className="border border-neutral-200 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-[0.12em] text-neutral-500">შეკვეთები</p>
          <p className="mt-2 text-3xl font-semibold text-black">{paidOrders.length}</p>
        </article>
        <article className="border border-neutral-200 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-[0.12em] text-neutral-500">შეფასებები</p>
          <p className="mt-2 text-3xl font-semibold text-black">{reviews.length}</p>
        </article>
        <article className="border border-neutral-200 bg-white p-4 shadow-sm">
          <p className="text-xs uppercase tracking-[0.12em] text-neutral-500">ჯამური ხარჯი</p>
          <p className="mt-2 text-3xl font-semibold text-black">{formatGel(totalSpent)}</p>
        </article>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <AppLink href="/account/profile" className="flex items-center gap-3 border border-neutral-200 bg-white p-4 hover:bg-neutral-50">
          <UserCircle2 size={18} />
          პროფილის მართვა
        </AppLink>
        <AppLink href="/account/orders" className="flex items-center gap-3 border border-neutral-200 bg-white p-4 hover:bg-neutral-50">
          <Package size={18} />
          შეკვეთების ისტორია
        </AppLink>
        <AppLink href="/account/reviews" className="flex items-center gap-3 border border-neutral-200 bg-white p-4 hover:bg-neutral-50 sm:col-span-2">
          <MessageSquareText size={18} />
          ჩემი შეფასებები
        </AppLink>
      </section>

      <section className="space-y-3">
        <h2 className="font-editorial text-3xl text-black">ბოლო შეკვეთები</h2>

        {orders.slice(0, 5).map((order) => (
          <article
            key={order.id}
            className="flex flex-wrap items-center justify-between gap-3 border border-neutral-200 bg-white p-4 shadow-sm"
          >
            <div>
              <p className="text-sm text-neutral-600">შეკვეთა #{order.id.slice(0, 8)}</p>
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

        {orders.length === 0 ? (
          <div className="border border-dashed border-neutral-300 bg-white p-8 text-sm text-neutral-600">
            შეკვეთები ჯერ არ გაქვს.
          </div>
        ) : null}
      </section>
    </div>
  );
}
