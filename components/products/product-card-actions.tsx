"use client";

import { Eye, ShoppingBag } from "lucide-react";

import { AppLink } from "@/components/ui/AppLink";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ProductCardActionsProps {
  productHref: string;
  onAddToCart: () => void;
  className?: string;
  addToCartLabel?: string;
}

function ActionLabel({ label }: { label: string }) {
  return (
    <span className="overflow-hidden whitespace-nowrap text-sm opacity-0 transition-all duration-200 ease-out max-w-0 group-hover:max-w-[120px] group-hover:opacity-100 group-focus-visible:max-w-[120px] group-focus-visible:opacity-100">
      {label}
    </span>
  );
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
          <Button
            type="button"
            variant="outline-light"
            onClick={onAddToCart}
            className="group inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-white/95 px-3 text-black shadow-sm transition-all duration-200 hover:bg-white"
            aria-label={addToCartLabel}
          >
            <ShoppingBag size={18} />
            <ActionLabel label={addToCartLabel} />
          </Button>

          <AppLink
            href={productHref}
            variant="outline"
            tone="light"
            className="group inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-white/95 px-3 text-black shadow-sm transition-all duration-200 hover:bg-white"
            aria-label="ვრცლად"
          >
            <Eye size={18} />
            <ActionLabel label="ვრცლად" />
          </AppLink>
        </div>
      </div>
    </div>
  );
}
