"use client";

import { useRef, useState } from "react";

import { ShoppingCart } from "lucide-react";

import { useCart } from "@/components/providers/cart-provider";
import { Button } from "@/components/ui/button";
import { animateImageToCart } from "@/lib/animations/fly-to-cart";
import { cn } from "@/lib/utils";

interface AddToCartButtonProps {
  product: {
    id: string;
    slug: string;
    name: string;
    priceGel: number;
    imageUrl: string;
  };
  className?: string;
  disabled?: boolean;
  disabledLabel?: string;
}

export function AddToCartButton({
  product,
  className,
  disabled = false,
  disabledLabel = "არ არის ხელმისაწვდომი",
}: AddToCartButtonProps) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  return (
    <Button
      ref={buttonRef}
      type="button"
      variant="primary"
      className={cn(className)}
      disabled={disabled}
      onClick={() => {
        if (disabled) {
          return;
        }

        animateImageToCart(product.imageUrl, buttonRef.current);
        addItem(
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            priceGel: product.priceGel,
            imageUrl: product.imageUrl,
          },
          1,
        );
        setAdded(true);
        setTimeout(() => setAdded(false), 1200);
      }}
    >
      <ShoppingCart className="w-5 h-5 mr-2" />
      {disabled ? disabledLabel : added ? "დამატებულია" : "კალათაში დამატება"}
    </Button>
  );
}
