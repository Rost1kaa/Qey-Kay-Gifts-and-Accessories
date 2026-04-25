"use client";

import { Heart } from "lucide-react";

import { useWishlist } from "@/components/providers/wishlist-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface WishlistButtonProps {
  productId: string;
  compact?: boolean;
  className?: string;
}

export function WishlistButton({ productId, compact = false, className }: WishlistButtonProps) {
  const { isWished, isLoading, toggleWishlist } = useWishlist();
  const isSaved = isWished(productId);

  if (compact) {
    return (
      <Button
        type="button"
        variant="outline-light"
        size="icon"
        onClick={() => void toggleWishlist(productId)}
        disabled={isLoading}
        className={cn(
          "h-9 w-9 rounded-full border-black bg-white text-black hover:bg-black hover:text-white active:bg-black active:text-white",
          className,
        )}
        aria-label={isSaved ? "რჩეულებიდან ამოშლა" : "რჩეულებში დამატება"}
        aria-pressed={isSaved}
      >
        <Heart size={14} fill={isSaved ? "currentColor" : "none"} />
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="primary"
      onClick={() => void toggleWishlist(productId)}
      disabled={isLoading}
      className={cn(
        "border-black bg-black text-white hover:bg-white hover:text-black active:bg-white active:text-black",
        className,
      )}
      aria-label={isSaved ? "რჩეულებიდან ამოშლა" : "რჩეულებში დამატება"}
      aria-pressed={isSaved}
    >
      <Heart size={14} fill={isSaved ? "currentColor" : "none"} />
      {isSaved ? "რჩეულებშია" : "რჩეულებში"}
    </Button>
  );
}
