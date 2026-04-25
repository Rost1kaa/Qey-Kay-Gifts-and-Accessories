import { notFound } from "next/navigation";

import { FulfillmentStatusBadge } from "@/components/orders/fulfillment-status-badge";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { ReviewSubmitForm } from "@/components/reviews/review-submit-form";
import { AppLink } from "@/components/ui/AppLink";
import { requireAuthenticatedUser } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data/repository";
import { getFulfillmentStep, getFulfillmentStatusLabel, getFulfillmentTimeline, isFulfillmentDelivered } from "@/lib/fulfillment-status";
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

export default async function AccountOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAuthenticatedUser("/register");
  const { id } = await params;

  const repository = getRepository();
  const order = await repository.getOrderById(id);

  if (!order || order.user_id !== user.id) {
    notFound();
  }

  const existingReview = await repository.getReviewByOrderId(order.id);
  const canReview = isFulfillmentDelivered(order.fulfillment) && !existingReview;
  const currentStep = getFulfillmentStep(order.fulfillment);
  const timeline = getFulfillmentTimeline();

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4">
        <div>
          <h1 className="font-editorial text-4xl text-black">შეკვეთა #{order.id.slice(0, 8)}</h1>
          <p className="mt-1 text-sm text-neutral-600">{formatDate(order.created_at)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.status} />
          <FulfillmentStatusBadge status={order.fulfillment} />
        </div>
      </header>

      <section className="space-y-4 border border-neutral-200 bg-white p-5 shadow-sm">
        <h2 className="font-editorial text-2xl text-black">მიტანის პროგრესი</h2>
        <ol className="grid gap-3 sm:grid-cols-4">
          {timeline.map((step, index) => {
            const active = order.fulfillment === "canceled" ? false : index <= currentStep;
            return (
              <li
                key={step}
                className={`rounded border px-3 py-2 text-sm ${
                  active ? "border-black bg-black text-white" : "border-neutral-200 bg-white text-black"
                }`}
              >
                {getFulfillmentStatusLabel(step)}
              </li>
            );
          })}
        </ol>
        {order.fulfillment === "canceled" ? (
          <p className="text-sm text-neutral-700">შეკვეთა გაუქმებულია.</p>
        ) : null}
      </section>

      <section className="space-y-3 border border-neutral-200 bg-white p-5 shadow-sm">
        <h2 className="font-editorial text-2xl text-black">მიწოდების ინფორმაცია</h2>
        <dl className="grid gap-2 text-sm text-neutral-700 sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-[0.12em] text-neutral-500">მიმღები</dt>
            <dd className="mt-1 text-black">{order.customer_name || "-"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-[0.12em] text-neutral-500">ტელეფონი</dt>
            <dd className="mt-1 text-black">{order.customer_phone || "-"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-[0.12em] text-neutral-500">ქვეყანა</dt>
            <dd className="mt-1 text-black">{order.ship_country || "საქართველო"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-[0.12em] text-neutral-500">ქალაქი</dt>
            <dd className="mt-1 text-black">{order.ship_city || "-"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs uppercase tracking-[0.12em] text-neutral-500">მისამართი</dt>
            <dd className="mt-1 text-black">
              {[order.ship_address1, order.ship_address2].filter(Boolean).join(", ") || "-"}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs uppercase tracking-[0.12em] text-neutral-500">შენიშვნა</dt>
            <dd className="mt-1 text-black">{order.ship_notes || "-"}</dd>
          </div>
        </dl>
      </section>

      <section className="space-y-3 border border-neutral-200 bg-white p-5 shadow-sm">
        <h2 className="font-editorial text-2xl text-black">ნივთები</h2>
        <ul className="space-y-2">
          {order.items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-2">
              <span className="text-sm text-black">{item.product.name_ka}</span>
              <span className="text-sm text-neutral-600">
                {item.qty} x {formatGel(Number(item.unit_price_gel))}
              </span>
            </li>
          ))}
        </ul>
        <p className="pt-2 text-lg font-semibold text-black">სულ: {formatGel(Number(order.total_gel))}</p>
      </section>

      {order.status === "paid" && order.invoice_number && order.invoice_url ? (
        <section className="flex flex-wrap items-center justify-between gap-3 border border-neutral-200 bg-white p-5 shadow-sm">
          <div>
            <h2 className="font-editorial text-2xl text-black">Invoice</h2>
            <p className="mt-1 text-sm text-neutral-600">{order.invoice_number}</p>
          </div>
          <AppLink href={order.invoice_url} target="_blank" rel="noreferrer" variant="outline" tone="light">
            Download PDF
          </AppLink>
        </section>
      ) : null}

      {existingReview ? (
        <section className="border border-neutral-200 bg-white p-5 shadow-sm">
          <h2 className="font-editorial text-2xl text-black">შენი შეფასება</h2>
          <p className="mt-2 text-sm text-black">{existingReview.body}</p>
          <p className="mt-2 text-xs uppercase tracking-[0.12em] text-neutral-600">
            {existingReview.is_published ? "გამოქვეყნებულია" : "მოლოდინში"}
          </p>
        </section>
      ) : null}

      {canReview ? <ReviewSubmitForm orderId={order.id} /> : null}
    </div>
  );
}
