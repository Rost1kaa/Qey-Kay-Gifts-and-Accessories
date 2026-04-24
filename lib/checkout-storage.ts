import {
  safeSessionStorageGetItem,
  safeSessionStorageRemoveItem,
  safeSessionStorageSetItem,
} from "@/lib/browser-storage";

export const CHECKOUT_PENDING_ORDER_ID_STORAGE_KEY = "qey_pending_checkout_order_id";

export function rememberPendingCheckoutOrderId(orderId: string) {
  if (!orderId) {
    return false;
  }

  return safeSessionStorageSetItem(CHECKOUT_PENDING_ORDER_ID_STORAGE_KEY, orderId);
}

export function readPendingCheckoutOrderId() {
  return safeSessionStorageGetItem(CHECKOUT_PENDING_ORDER_ID_STORAGE_KEY);
}

export function clearPendingCheckoutOrderId() {
  return safeSessionStorageRemoveItem(CHECKOUT_PENDING_ORDER_ID_STORAGE_KEY);
}
