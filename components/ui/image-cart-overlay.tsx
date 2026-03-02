"use client";

import { ShoppingBag } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { Tone } from "@/lib/tone";
import { cn } from "@/lib/utils";

interface ImageCartOverlayProps {
  onAddToCart: () => void;
  className?: string;
  ariaLabel?: string;
  tone?: Tone;
}

export function ImageCartOverlay({
  onAddToCart,
  className,
  ariaLabel = "კალათაში დამატება",
  tone = "light",
}: ImageCartOverlayProps) {
  const isLight = tone === "light";

  return (
    <div className={cn("pointer-events-none absolute inset-0", className)}>
      <div
        className={cn(
          "absolute inset-0 opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100 group-focus-within:opacity-100",
          isLight ? "bg-white/70 backdrop-blur-[1px]" : "bg-black/45",
        )}
      />
      <div className="absolute inset-0 flex items-center justify-center">
        <Button
          type="button"
          variant={isLight ? "outline-light" : "outline-dark"}
          size="icon"
          onClick={onAddToCart}
          className={cn(
            "pointer-events-auto h-12 w-12 opacity-0 transition-all duration-300 ease-out translate-y-1 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100",
            isLight ? "border-black bg-white/80 text-black" : "border-white text-white",
          )}
          aria-label={ariaLabel}
        >
          <ShoppingBag size={18} />
        </Button>
      </div>
    </div>
  );
}

