"use client";

import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

interface StarRatingProps {
  value: number;
  onChange?: (next: number) => void;
  size?: number;
  readOnly?: boolean;
  tone?: "neutral" | "gold";
  className?: string;
}

export function StarRating({
  value,
  onChange,
  size = 18,
  readOnly = false,
  tone = "neutral",
  className,
}: StarRatingProps) {
  const activeReadOnlyClass = tone === "gold" ? "fill-amber-500 text-amber-500" : "fill-black text-black";

  return (
    <div className={cn("inline-flex items-center gap-1", className)} role="radiogroup" aria-label="შეფასება">
      {Array.from({ length: 5 }).map((_, index) => {
        const ratingValue = index + 1;
        const active = ratingValue <= value;

        if (readOnly || !onChange) {
          return (
            <span key={ratingValue} className="inline-flex" aria-hidden="true">
              <Star size={size} className={cn("transition-colors", active ? activeReadOnlyClass : "text-neutral-300")} />
            </span>
          );
        }

        return (
          <button
            key={ratingValue}
            type="button"
            className="inline-flex cursor-pointer rounded p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30"
            onClick={() => onChange(ratingValue)}
            aria-label={`${ratingValue} ვარსკვლავი`}
            aria-checked={active}
            role="radio"
          >
            <Star size={size} className={cn("transition-colors", active ? "fill-black text-black" : "text-neutral-300 hover:text-black")} />
          </button>
        );
      })}
    </div>
  );
}
