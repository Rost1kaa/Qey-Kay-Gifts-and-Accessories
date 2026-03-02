import type { OrderStatus } from "@/lib/types";

export const orderStatusLabelMap: Record<OrderStatus, string> = {
  pending_payment: "მოლოდინში",
  paid: "გადახდილი",
  failed: "წარუმატებელი",
  canceled: "გაუქმებული",
  shipped: "გაგზავნილი",
  delivered: "მიტანილი",
};

export function getOrderStatusLabel(status: OrderStatus) {
  return orderStatusLabelMap[status] ?? status;
}

const progressOrder: OrderStatus[] = ["pending_payment", "paid", "shipped", "delivered"];

export function getOrderStatusStep(status: OrderStatus) {
  const index = progressOrder.indexOf(status);
  return index === -1 ? 0 : index;
}

export function isDeliveredStatus(status: OrderStatus) {
  return status === "delivered";
}
