"use client";

import { Heart } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";

interface WishlistButtonProps {
  productId: string;
}

export function WishlistButton({ productId }: WishlistButtonProps) {
  const storageKey = useMemo(() => `qey_wishlist_${productId}`, [productId]);
  const [isSaved, setIsSaved] = useState(() => {
    if (typeof window === "undefined") {
      return false;
    }
    return localStorage.getItem(storageKey) === "1";
  });

  function toggleWishlist() {
    const next = !isSaved;
    setIsSaved(next);

    if (typeof window === "undefined") {
      return;
    }

    if (next) {
      localStorage.setItem(storageKey, "1");
      return;
    }

    localStorage.removeItem(storageKey);
  }

  return (
    <Button
      type="button"
      variant="primary"
      onClick={toggleWishlist}
      className="border-black bg-black text-white hover:bg-white hover:text-black active:bg-white active:text-black"
      aria-label={isSaved ? "რჩეულებიდან ამოშლა" : "რჩეულებში დამატება"}
      aria-pressed={isSaved}
    >
      <Heart size={14} fill={isSaved ? "currentColor" : "none"} />
      {isSaved ? "რჩეულებშია" : "რჩეულებში"}
    </Button>
  );
}

