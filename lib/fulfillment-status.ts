import type { FulfillmentStatus } from "@/lib/types";

export const fulfillmentStatusLabelMap: Record<FulfillmentStatus, string> = {
  new: "ახალი",
  packing: "შეფუთვაში",
  shipped: "გაგზავნილია",
  delivered: "მიტანილია",
  canceled: "გაუქმებულია",
};

const timelineOrder: FulfillmentStatus[] = ["new", "packing", "shipped", "delivered"];

export function getFulfillmentStatusLabel(status: FulfillmentStatus) {
  return fulfillmentStatusLabelMap[status] ?? status;
}

export function getFulfillmentStep(status: FulfillmentStatus) {
  const index = timelineOrder.indexOf(status);
  return index === -1 ? 0 : index;
}

export function isFulfillmentDelivered(status: FulfillmentStatus) {
  return status === "delivered";
}

export function getFulfillmentTimeline() {
  return timelineOrder;
}

