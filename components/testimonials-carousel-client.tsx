"use client";

import { motion, useAnimationControls } from "framer-motion";
import { useEffect, useMemo, useState } from "react";

import { ReviewCard } from "@/components/reviews/review-card";
import type { ReviewWithAuthor } from "@/lib/types";

interface TestimonialsCarouselClientProps {
  reviews: ReviewWithAuthor[];
}

const SCROLL_DURATION_SECONDS = 30;

export function TestimonialsCarouselClient({ reviews }: TestimonialsCarouselClientProps) {
  const controls = useAnimationControls();
  const [isPaused, setIsPaused] = useState(false);

  const loopedReviews = useMemo(() => {
    if (reviews.length === 0) {
      return [];
    }

    return [...reviews, ...reviews];
  }, [reviews]);

  useEffect(() => {
    if (loopedReviews.length === 0) {
      controls.stop();
      return;
    }

    if (isPaused) {
      controls.stop();
      return;
    }

    void controls.start({
      x: "-50%",
      transition: {
        ease: "linear",
        duration: SCROLL_DURATION_SECONDS,
        repeat: Infinity,
      },
    });
  }, [controls, isPaused, loopedReviews.length]);

  return (
    <section className="mx-auto max-w-6xl py-14 text-center lg:py-20">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.16em] text-neutral-600">შეფასებები</p>
        <h2 className="font-serif text-4xl text-black">რას ამბობენ ჩვენზე</h2>
      </div>

      {reviews.length === 0 ? (
        <div className="mx-auto mt-10 max-w-3xl rounded-xl border border-neutral-200 bg-white px-8 py-12 shadow-sm">
          <p className="text-base text-neutral-600">მომხმარებლების შეფასებები მალე გამოჩნდება.</p>
        </div>
      ) : (
        <div
          className="mt-10"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocusCapture={() => setIsPaused(true)}
          onBlurCapture={() => setIsPaused(false)}
        >
          <div className="mx-auto overflow-hidden max-w-[min(85vw,340px)] md:max-w-[704px] xl:max-w-[1068px]">
            <motion.div animate={controls} initial={{ x: 0 }} className="flex w-max gap-6 pr-6">
              {loopedReviews.map((review, index) => (
                <div
                  key={`${review.id}-${index}`}
                  className="w-[min(85vw,340px)] shrink-0 md:w-[340px]"
                  aria-hidden={index >= reviews.length}
                >
                  <ReviewCard review={review} className="h-full text-left" />
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      )}
    </section>
  );
}
