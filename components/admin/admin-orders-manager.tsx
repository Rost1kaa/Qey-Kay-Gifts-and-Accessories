"use client";

import { useMemo, useState } from "react";

import { FulfillmentStatusBadge } from "@/components/orders/fulfillment-status-badge";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { FulfillmentStatus, OrderWithItems } from "@/lib/types";
import { formatGel } from "@/lib/utils";

interface AdminOrdersManagerProps {
  initialOrders: OrderWithItems[];
  highlightId?: string;
}

const fulfillmentOptions: Array<{ value: FulfillmentStatus; label: string }> = [
  { value: "new", label: "ახალი" },
  { value: "packing", label: "შეფუთვაში" },
  { value: "shipped", label: "გაგზავნილია" },
  { value: "delivered", label: "მიტანილია" },
  { value: "canceled", label: "გაუქმებულია" },
];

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

export function AdminOrdersManager({ initialOrders, highlightId }: AdminOrdersManagerProps) {
  const [orders, setOrders] = useState(initialOrders);
  const [notes, setNotes] = useState<Record<string, string>>(
    () =>
      initialOrders.reduce<Record<string, string>>((acc, order) => {
        acc[order.id] = order.admin_note ?? "";
        return acc;
      }, {}),
  );
  const [savingOrderId, setSavingOrderId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sorted = useMemo(
    () => [...orders].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [orders],
  );

  async function patchOrder(orderId: string, payload: { fulfillment?: FulfillmentStatus; admin_note?: string | null }) {
    setSavingOrderId(orderId);
    setError(null);

    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const json = (await response.json().catch(() => ({}))) as { order?: OrderWithItems; error?: string };
      if (!response.ok || !json.order) {
        throw new Error(json.error || "განახლება ვერ შესრულდა.");
      }

      setOrders((prev) => prev.map((entry) => (entry.id === orderId ? json.order! : entry)));
      setNotes((prev) => ({ ...prev, [orderId]: json.order!.admin_note ?? "" }));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "განახლება ვერ შესრულდა.");
    } finally {
      setSavingOrderId(null);
    }
  }

  if (sorted.length === 0) {
    return (
      <div className="border border-dashed border-neutral-300 bg-white p-8 text-sm text-neutral-600">
        შეკვეთები არ არის.
      </div>
    );
  }

  return (
    <section className="space-y-3">
      {error ? <p className="text-sm text-red-700">{error}</p> : null}

      {sorted.map((order) => {
        const isSaving = savingOrderId === order.id;
        const shippingAddress = [order.ship_city, order.ship_address1].filter(Boolean).join(", ");

        return (
          <article
            key={order.id}
            className={`space-y-4 border p-4 shadow-sm ${
              highlightId === order.id ? "border-black bg-neutral-50" : "border-neutral-200 bg-white"
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-sm text-neutral-600">{formatDate(order.created_at)}</p>
                <p className="text-base font-semibold text-black">#{order.id.slice(0, 8)}</p>
                <p className="text-sm text-black">{formatGel(Number(order.total_gel))}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <OrderStatusBadge status={order.status} />
                <FulfillmentStatusBadge status={order.fulfillment} />
              </div>
            </div>

            <div className="grid gap-3 text-sm text-neutral-700 sm:grid-cols-2">
              <p>
                <span className="text-neutral-500">მიმღები:</span> {order.customer_name || "-"}
              </p>
              <p>
                <span className="text-neutral-500">ტელეფონი:</span> {order.customer_phone || "-"}
              </p>
              <p className="sm:col-span-2">
                <span className="text-neutral-500">მისამართი:</span> {shippingAddress || "-"}
              </p>
            </div>

            <ul className="space-y-1 text-sm text-neutral-700">
              {order.items.map((item) => (
                <li key={item.id} className="flex justify-between gap-2">
                  <span>{item.product.name_ka}</span>
                  <span>
                    {item.qty} x {formatGel(Number(item.unit_price_gel))}
                  </span>
                </li>
              ))}
            </ul>

            {order.status === "paid" && order.invoice_number && order.invoice_url ? (
              <div className="flex flex-wrap items-center justify-between gap-3 border border-neutral-100 bg-neutral-50 px-3 py-2 text-sm">
                <span className="font-medium text-black">Invoice {order.invoice_number}</span>
                <a
                  href={order.invoice_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold uppercase tracking-[0.12em] text-black underline underline-offset-4"
                >
                  Download PDF
                </a>
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-[220px_1fr_auto] sm:items-end">
              <label className="space-y-1 text-sm text-black">
                <span>მიტანის სტატუსი</span>
                <select
                  value={order.fulfillment}
                  onChange={(event) => patchOrder(order.id, { fulfillment: event.target.value as FulfillmentStatus })}
                  disabled={isSaving}
                  className="h-11 w-full border border-neutral-200 bg-white px-3 text-black focus:border-black focus:outline-none focus:ring-2 focus:ring-black/10"
                >
                  {fulfillmentOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-sm text-black">
                <span>ადმინისტრატორის შენიშვნა</span>
                <Input
                  value={notes[order.id] ?? ""}
                  onChange={(event) =>
                    setNotes((prev) => ({
                      ...prev,
                      [order.id]: event.target.value,
                    }))
                  }
                  placeholder="შიდა შენიშვნა"
                />
              </label>

              <Button
                type="button"
                variant="outline-light"
                disabled={isSaving}
                onClick={() => patchOrder(order.id, { admin_note: notes[order.id]?.trim() || null })}
                className="uppercase tracking-[0.1em]"
              >
                შენახვა
              </Button>
            </div>
          </article>
        );
      })}
    </section>
  );
}
