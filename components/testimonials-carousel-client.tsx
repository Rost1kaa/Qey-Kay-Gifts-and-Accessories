"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";

import { ReviewCard } from "@/components/reviews/review-card";
import type { ReviewWithAuthor } from "@/lib/types";
import { cn } from "@/lib/utils";

interface TestimonialsCarouselClientProps {
  reviews: ReviewWithAuthor[];
}

const AUTOPLAY_MS = 5000;

function takeWrappedItems<T>(items: T[], start: number, count: number) {
  if (items.length === 0 || count <= 0) {
    return [] as T[];
  }

  return Array.from({ length: count }, (_, offset) => {
    const index = (start + offset) % items.length;
    return items[index]!;
  });
}

export function TestimonialsCarouselClient({ reviews }: TestimonialsCarouselClientProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const shouldUseAutoplay = reviews.length >= 4;

  useEffect(() => {
    if (!shouldUseAutoplay || reviews.length <= 1 || paused) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % reviews.length);
    }, AUTOPLAY_MS);

    return () => window.clearInterval(intervalId);
  }, [paused, reviews.length, shouldUseAutoplay]);

  const safeIndex = reviews.length > 0 ? activeIndex % reviews.length : 0;
  const visibleReviews = useMemo(
    () => takeWrappedItems(reviews, safeIndex, 3),
    [reviews, safeIndex],
  );

  if (reviews.length === 0) {
    return (
      <section className="mx-auto max-w-6xl py-14 text-center lg:py-20">
        <div className="space-y-2">
          <p className="text-xs uppercase text-neutral-600">შეფასებები</p>
          <h2 className="font-serif text-4xl text-black">რას ამბობენ ჩვენზე</h2>
        </div>
        <div className="mx-auto mt-10 max-w-3xl rounded-xl border border-neutral-200 bg-white px-8 py-12 shadow-sm">
          <p className="text-base text-neutral-600">მომხმარებლების შეფასებები მალე გამოჩნდება.</p>
        </div>
      </section>
    );
  }

  if (!shouldUseAutoplay) {
    return (
      <section className="mx-auto max-w-6xl py-14 text-center lg:py-20">
        <div className="space-y-2">
          <p className="text-xs uppercase text-neutral-600">შეფასებები</p>
          <h2 className="font-serif text-4xl text-black">რას ამბობენ ჩვენზე</h2>
        </div>

        <div className="mx-auto mt-10 grid max-w-6xl gap-5 md:grid-cols-2 xl:grid-cols-3">
          {reviews.map((review) => (
            <ReviewCard key={review.id} review={review} className="h-full text-left" />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl py-14 text-center lg:py-20">
      <div className="space-y-2">
        <p className="text-xs uppercase text-neutral-600">შეფასებები</p>
        <h2 className="font-serif text-4xl text-black">რას ამბობენ ჩვენზე</h2>
      </div>

      <div
        className="mx-auto mt-10 w-full max-w-6xl overflow-hidden"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={safeIndex}
            className="grid gap-5 md:grid-cols-2 xl:grid-cols-3"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
          >
            {visibleReviews.map((review, index) => (
              <ReviewCard
                key={`${review.id}-${index}`}
                review={review}
                className={cn(
                  "h-full text-left",
                  index >= 1 && "hidden md:block",
                  index >= 2 && "md:hidden xl:block",
                )}
              />
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
