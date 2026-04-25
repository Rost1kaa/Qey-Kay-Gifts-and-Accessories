"use client";

import { useEffect } from "react";

import { clearPendingCheckoutOrderId } from "@/lib/checkout-storage";

export function CheckoutPendingOrderReset() {
  useEffect(() => {
    clearPendingCheckoutOrderId();
  }, []);

  return null;
}
