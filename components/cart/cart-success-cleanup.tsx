"use client";

import { useEffect } from "react";

import { useCart } from "@/components/providers/cart-provider";

interface CartSuccessCleanupProps {
  productIds: string[];
}

export function CartSuccessCleanup({ productIds }: CartSuccessCleanupProps) {
  const { clearPurchasedItems } = useCart();

  useEffect(() => {
    clearPurchasedItems(productIds);
  }, [clearPurchasedItems, productIds]);

  return null;
}
