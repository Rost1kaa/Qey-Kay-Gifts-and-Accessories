import { notFound } from "next/navigation";

import { ReviewSubmitForm } from "@/components/reviews/review-submit-form";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { requireAuthenticatedUser } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data/repository";
import { getOrderStatusStep, isDeliveredStatus } from "@/lib/order-status";
import { formatGel } from "@/lib/utils";

const timelineSteps = [
  { key: "pending_payment", label: "მოლოდინში" },
  { key: "paid", label: "გადახდილი" },
  { key: "shipped", label: "გაგზავნილი" },
  { key: "delivered", label: "მიტანილი" },
] as const;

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
  const canReview = isDeliveredStatus(order.status) && !existingReview;
  const currentStep = getOrderStatusStep(order.status);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4">
        <div>
          <h1 className="font-editorial text-4xl text-black">შეკვეთა #{order.id.slice(0, 8)}</h1>
          <p className="mt-1 text-sm text-neutral-600">{formatDate(order.created_at)}</p>
        </div>
        <OrderStatusBadge status={order.status} />
      </header>

      <section className="space-y-4 border border-neutral-200 bg-white p-5 shadow-sm">
        <h2 className="font-editorial text-2xl text-black">სტატუსის პროგრესი</h2>
        <ol className="grid gap-3 sm:grid-cols-4">
          {timelineSteps.map((step, index) => {
            const active = index <= currentStep;
            return (
              <li
                key={step.key}
                className={`rounded border px-3 py-2 text-sm ${
                  active ? "border-black bg-black text-white" : "border-neutral-200 bg-white text-black"
                }`}
              >
                {step.label}
              </li>
            );
          })}
        </ol>
      </section>

      <section className="space-y-3 border border-neutral-200 bg-white p-5 shadow-sm">
        <h2 className="font-editorial text-2xl text-black">ნივთები</h2>
        <ul className="space-y-2">
          {order.items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-2">
              <span className="text-sm text-black">{item.product.name_ka}</span>
              <span className="text-sm text-neutral-600">{item.qty} x {formatGel(Number(item.unit_price_gel))}</span>
            </li>
          ))}
        </ul>
        <p className="pt-2 text-lg font-semibold text-black">სულ: {formatGel(Number(order.total_gel))}</p>
      </section>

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
