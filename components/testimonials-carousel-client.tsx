"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

import { ReviewCard } from "@/components/reviews/review-card";
import type { ReviewWithAuthor } from "@/lib/types";

interface TestimonialsCarouselClientProps {
  reviews: ReviewWithAuthor[];
}

const AUTOPLAY_MS = 5000;

export function TestimonialsCarouselClient({ reviews }: TestimonialsCarouselClientProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (reviews.length <= 1 || paused) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % reviews.length);
    }, AUTOPLAY_MS);

    return () => window.clearInterval(intervalId);
  }, [paused, reviews.length]);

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

  return (
    <section className="mx-auto max-w-6xl py-14 text-center lg:py-20">
      <div className="space-y-2">
        <p className="text-xs uppercase text-neutral-600">შეფასებები</p>
        <h2 className="font-serif text-4xl text-black">რას ამბობენ ჩვენზე</h2>
      </div>

      <div
        className="mx-auto mt-10 max-w-[760px]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={reviews[activeIndex]?.id ?? activeIndex}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -24 }}
            transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
          >
            <ReviewCard review={reviews[activeIndex]!} className="mx-auto text-left" />
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
