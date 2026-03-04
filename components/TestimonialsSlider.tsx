"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { ReviewCard } from "@/components/reviews/review-card";
import { Button } from "@/components/ui/button";
import type { ReviewWithAuthor } from "@/lib/types";
import { cn } from "@/lib/utils";

interface TestimonialsSliderProps {
  reviews: ReviewWithAuthor[];
}

type SlideDirection = 1 | -1;

function getSlidesPerView(width: number) {
  if (width >= 1024) {
    return 3;
  }

  if (width >= 768) {
    return 2;
  }

  return 1;
}

function getVisibleReviews(reviews: ReviewWithAuthor[], startIndex: number, count: number) {
  if (reviews.length === 0 || count <= 0) {
    return [];
  }

  return Array.from({ length: count }, (_, offset) => reviews[(startIndex + offset) % reviews.length]);
}

const slideVariants = {
  enter: (direction: SlideDirection) => ({
    opacity: 0,
    x: direction > 0 ? 42 : -42,
  }),
  center: {
    opacity: 1,
    x: 0,
  },
  exit: (direction: SlideDirection) => ({
    opacity: 0,
    x: direction > 0 ? -42 : 42,
  }),
};

export function TestimonialsSlider({ reviews }: TestimonialsSliderProps) {
  const shouldUseSlider = reviews.length >= 4;

  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<SlideDirection>(1);
  const [isPaused, setIsPaused] = useState(false);
  const [slidesPerView, setSlidesPerView] = useState(1);

  useEffect(() => {
    function syncViewport() {
      setSlidesPerView(getSlidesPerView(window.innerWidth));
    }

    syncViewport();
    window.addEventListener("resize", syncViewport);
    return () => window.removeEventListener("resize", syncViewport);
  }, []);

  useEffect(() => {
    if (!shouldUseSlider || isPaused || reviews.length === 0) {
      return;
    }

    const interval = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((current) => (current + 1) % reviews.length);
    }, 5000);

    return () => window.clearInterval(interval);
  }, [isPaused, reviews.length, shouldUseSlider]);

  const normalizedActiveIndex = reviews.length === 0 ? 0 : activeIndex % reviews.length;

  const visibleReviews = useMemo(
    () => (shouldUseSlider ? getVisibleReviews(reviews, normalizedActiveIndex, slidesPerView) : reviews),
    [normalizedActiveIndex, reviews, shouldUseSlider, slidesPerView],
  );

  function goNext() {
    if (reviews.length === 0) {
      return;
    }

    setDirection(1);
    setActiveIndex((current) => (current + 1) % reviews.length);
  }

  function goPrev() {
    if (reviews.length === 0) {
      return;
    }

    setDirection(-1);
    setActiveIndex((current) => (current - 1 + reviews.length) % reviews.length);
  }

  function goTo(index: number) {
    if (index === normalizedActiveIndex || index < 0 || index >= reviews.length) {
      return;
    }

    setDirection(index > normalizedActiveIndex ? 1 : -1);
    setActiveIndex(index);
  }

  return (
    <section className="mx-auto max-w-6xl py-14 text-center lg:py-20">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.16em] text-neutral-600">შეფასებები</p>
        <h2 className="font-editorial text-4xl text-black">რას ამბობენ ჩვენზე</h2>
      </div>

      {reviews.length === 0 ? (
        <div className="mx-auto mt-10 max-w-3xl rounded-xl border border-neutral-200 bg-white px-8 py-12 shadow-sm">
          <p className="text-base text-neutral-600">მომხმარებლების შეფასებები მალე გამოჩნდება.</p>
        </div>
      ) : shouldUseSlider ? (
        <div
          className="mt-10 space-y-6"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocusCapture={() => setIsPaused(true)}
          onBlurCapture={() => setIsPaused(false)}
        >
          <div className="overflow-hidden">
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div
                key={`${normalizedActiveIndex}-${slidesPerView}`}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.6, ease: "easeInOut" }}
                className="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
              >
                {visibleReviews.map((review, index) => (
                  <ReviewCard key={`${review.id}-${index}`} review={review} className="h-full text-left" />
                ))}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="flex items-center justify-center gap-3">
            <Button
              type="button"
              variant="outline-light"
              size="icon"
              className="h-10 w-10 rounded-full"
              onClick={goPrev}
              aria-label="წინა შეფასებები"
            >
              <ChevronLeft size={18} />
            </Button>

            <div className="flex items-center gap-2">
              {reviews.map((review, index) => (
                <button
                  key={review.id}
                  type="button"
                  onClick={() => goTo(index)}
                  aria-label={`${index + 1} შეფასება`}
                  className={cn(
                    "h-2.5 w-2.5 cursor-pointer rounded-full border border-black transition-colors",
                    normalizedActiveIndex === index ? "bg-black" : "bg-white hover:bg-neutral-200",
                  )}
                />
              ))}
            </div>

            <Button
              type="button"
              variant="outline-light"
              size="icon"
              className="h-10 w-10 rounded-full"
              onClick={goNext}
              aria-label="შემდეგი შეფასებები"
            >
              <ChevronRight size={18} />
            </Button>
          </div>
        </div>
      ) : (
        <div className="mx-auto mt-10 grid max-w-6xl gap-4 md:grid-cols-2 xl:grid-cols-3">
          {reviews.map((review) => (
            <ReviewCard key={review.id} review={review} className="h-full text-left" />
          ))}
        </div>
      )}
    </section>
  );
}
