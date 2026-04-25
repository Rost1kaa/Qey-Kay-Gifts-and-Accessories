"use client";

import { Eye, ShoppingBag } from "lucide-react";

import { IconLabelButton } from "@/components/ui/IconLabelButton";
import { cn } from "@/lib/utils";

interface ProductCardActionsProps {
  productHref: string;
  onAddToCart: () => void;
  className?: string;
  addToCartLabel?: string;
  disableAddToCart?: boolean;
}

export function ProductCardActions({
  productHref,
  onAddToCart,
  className,
  addToCartLabel = "კალათაში",
  disableAddToCart = false,
}: ProductCardActionsProps) {
  return (
    <div className={cn("pointer-events-none absolute inset-0 z-10", className)}>
      <div className="absolute inset-0 bg-white/70 opacity-0 backdrop-blur-sm transition-opacity duration-[350ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:opacity-100 group-focus-within:opacity-100" />

      <div className="absolute inset-0 flex items-center justify-center p-4">
        <div className="pointer-events-auto flex items-center justify-center gap-3 translate-y-2 scale-[0.98] opacity-0 transition-all duration-[350ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-y-0 group-hover:scale-100 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:scale-100 group-focus-within:opacity-100">
          <IconLabelButton
            icon={<ShoppingBag className="h-5 w-5" strokeWidth={1.9} />}
            label={addToCartLabel}
            onClick={onAddToCart}
            disabled={disableAddToCart}
          />
          <IconLabelButton
            icon={<Eye className="h-5 w-5" strokeWidth={1.9} />}
            label="ვრცლად"
            href={productHref}
          />
        </div>
      </div>
    </div>
  );
}
