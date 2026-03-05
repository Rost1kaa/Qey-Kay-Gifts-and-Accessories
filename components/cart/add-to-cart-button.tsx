"use client";

import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { animateImageToCart } from "@/lib/animations/fly-to-cart";
import { cn } from "@/lib/utils";
import { useCart } from "@/components/providers/cart-provider";

interface AddToCartButtonProps {
  product: {
    id: string;
    slug: string;
    name: string;
    priceGel: number;
    imageUrl: string;
  };
  className?: string;
}

export function AddToCartButton({ product, className }: AddToCartButtonProps) {
  const { addItem } = useCart();
  const [added, setAdded] = useState(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  return (
    <Button
      ref={buttonRef}
      type="button"
      variant="primary"
      className={cn("uppercase tracking-[0.12em]", className)}
      onClick={() => {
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
      {added ? "დამატებულია" : "კალათაში დამატება"}
    </Button>
  );
}
