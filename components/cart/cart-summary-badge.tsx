"use client";

import { useCart } from "@/components/providers/cart-provider";

export function CartSummaryBadge() {
  const { totalQty } = useCart();

  if (totalQty <= 0) {
    return null;
  }

  return (
    <span
      className="absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1 text-[10px] font-semibold leading-none text-white"
      aria-label={`კალათაში ${totalQty} პროდუქტი`}
    >
      {totalQty}
    </span>
  );
}
