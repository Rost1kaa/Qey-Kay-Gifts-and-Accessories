"use client";

import { useWishlist } from "@/components/providers/wishlist-provider";

export function WishlistSummaryBadge() {
  const { total, isLoading } = useWishlist();

  if (isLoading || total <= 0) {
    return null;
  }

  return (
    <span
      className="absolute -right-1.5 -top-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1 text-[10px] font-semibold leading-none text-white"
      aria-label={`რჩეულებში ${total} პროდუქტი`}
    >
      {total}
    </span>
  );
}
