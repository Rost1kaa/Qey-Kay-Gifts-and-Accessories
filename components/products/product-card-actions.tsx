"use client";

import { Eye, ShoppingBag } from "lucide-react";

import { IconLabelButton } from "@/components/ui/IconLabelButton";
import { cn } from "@/lib/utils";

interface ProductCardActionsProps {
  productHref: string;
  onAddToCart: () => void;
  className?: string;
  addToCartLabel?: string;
}

export function ProductCardActions({
  productHref,
  onAddToCart,
  className,
  addToCartLabel = "კალათაში",
}: ProductCardActionsProps) {
  return (
    <div className={cn("pointer-events-none absolute inset-0 z-10", className)}>
      <div className="absolute inset-0 bg-white/70 opacity-0 backdrop-blur-sm transition-opacity duration-300 ease-out group-hover:opacity-100 group-focus-within:opacity-100" />

      <div className="absolute inset-0 flex items-center justify-center p-4">
        <div className="pointer-events-auto flex flex-col items-center gap-3 sm:flex-row">
          <IconLabelButton icon={<ShoppingBag size={18} />} label={addToCartLabel} onClick={onAddToCart} />
          <IconLabelButton icon={<Eye size={18} />} label="ვრცლად" href={productHref} />
        </div>
      </div>
    </div>
  );
}
