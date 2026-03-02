import type { OrderStatus } from "@/lib/types";
import { getOrderStatusLabel } from "@/lib/order-status";
import { cn } from "@/lib/utils";

interface OrderStatusBadgeProps {
  status: OrderStatus;
  className?: string;
}

const statusTone: Record<OrderStatus, string> = {
  pending_payment: "border-neutral-300 bg-white text-black",
  paid: "border-black bg-black text-white",
  failed: "border-neutral-500 bg-neutral-200 text-black",
  canceled: "border-neutral-400 bg-neutral-100 text-black",
  shipped: "border-black bg-white text-black",
  delivered: "border-black bg-black text-white",
};

export function OrderStatusBadge({ status, className }: OrderStatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-8 items-center rounded-full border px-3 text-[11px] font-semibold uppercase tracking-[0.12em]",
        statusTone[status],
        className,
      )}
    >
      {getOrderStatusLabel(status)}
    </span>
  );
}
