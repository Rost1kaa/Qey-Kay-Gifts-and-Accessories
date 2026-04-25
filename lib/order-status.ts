import type { OrderStatus } from "@/lib/types";

export const orderStatusLabelMap: Record<OrderStatus, string> = {
  pending_payment: "გადახდის მოლოდინში",
  paid: "გადახდილი",
  failed: "წარუმატებელი",
  canceled: "გაუქმებული",
  shipped: "გაგზავნილი (ძველი სტატუსი)",
  delivered: "მიტანილი (ძველი სტატუსი)",
};

export function getOrderStatusLabel(status: OrderStatus) {
  return orderStatusLabelMap[status] ?? status;
}

export function isPaidOrderStatus(status: OrderStatus) {
  return status === "paid" || status === "shipped" || status === "delivered";
}

