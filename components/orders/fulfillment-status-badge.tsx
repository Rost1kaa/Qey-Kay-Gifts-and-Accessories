import { getFulfillmentStatusLabel } from "@/lib/fulfillment-status";
import type { FulfillmentStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

interface FulfillmentStatusBadgeProps {
  status: FulfillmentStatus;
  className?: string;
}

const toneByStatus: Record<FulfillmentStatus, string> = {
  new: "border-neutral-300 bg-white text-black",
  packing: "border-black bg-black text-white",
  shipped: "border-black bg-white text-black",
  delivered: "border-black bg-black text-white",
  canceled: "border-neutral-400 bg-neutral-100 text-black",
};

export function FulfillmentStatusBadge({ status, className }: FulfillmentStatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex h-8 items-center rounded-full border px-3 text-[11px] font-semibold uppercase tracking-[0.12em]",
        toneByStatus[status],
        className,
      )}
    >
      {getFulfillmentStatusLabel(status)}
    </span>
  );
}

