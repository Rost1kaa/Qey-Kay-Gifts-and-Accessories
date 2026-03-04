"use client";

import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { ReviewCard } from "@/components/reviews/review-card";
import { Button } from "@/components/ui/button";
import type { ReviewWithAuthor } from "@/lib/types";
import { cn } from "@/lib/utils";

interface TestimonialsSliderProps {
  reviews: ReviewWithAuthor[];
}

function getSlidesPerView(width: number) {
  if (width >= 1024) {
    return 3;
  }

  if (width >= 768) {
    return 2;
  }

  return 1;
}

function buildPages(reviews: ReviewWithAuthor[], slidesPerView: number) {
  if (reviews.length === 0) {
    return [];
  }

  const safeSlides = Math.max(1, slidesPerView);
  const totalPages = Math.ceil(reviews.length / safeSlides);

  return Array.from({ length: totalPages }, (_, pageIndex) =>
    Array.from({ length: safeSlides }, (_, itemIndex) => {
      const reviewIndex = (pageIndex * safeSlides + itemIndex) % reviews.length;
      return reviews[reviewIndex];
    }),
  );
}

function normalizeIndex(index: number, length: number) {
  if (length <= 0) {
    return 0;
  }

  return ((index % length) + length) % length;
}

export function TestimonialsSlider({ reviews }: TestimonialsSliderProps) {
  const shouldUseSlider = reviews.length >= 4;
  const [slidesPerView, setSlidesPerView] = useState(1);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    function syncViewport() {
      setSlidesPerView(getSlidesPerView(window.innerWidth));
    }

    syncViewport();
    window.addEventListener("resize", syncViewport);
    return () => window.removeEventListener("resize", syncViewport);
  }, []);

  const pages = useMemo(() => buildPages(reviews, slidesPerView), [reviews, slidesPerView]);
  const totalPages = pages.length;
  const normalizedActiveIndex = normalizeIndex(activeIndex, totalPages);

  useEffect(() => {
    if (!shouldUseSlider || isPaused || totalPages <= 1) {
      return;
    }

    const interval = window.setInterval(() => {
      setActiveIndex((current) => current + 1);
    }, 5000);

    return () => window.clearInterval(interval);
  }, [isPaused, shouldUseSlider, totalPages]);

  function goNext() {
    if (totalPages <= 1) {
      return;
    }

    setActiveIndex((current) => (current + 1) % totalPages);
  }

  function goPrev() {
    if (totalPages <= 1) {
      return;
    }

    setActiveIndex((current) => current - 1);
  }

  function goToPage(pageIndex: number) {
    if (totalPages <= 1) {
      return;
    }

    setActiveIndex(pageIndex);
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
            <motion.div
              className="flex"
              animate={{ x: `-${normalizedActiveIndex * 100}%` }}
              transition={{
                ease: "easeInOut",
                duration: 0.6,
              }}
            >
              {pages.map((pageReviews, pageIndex) => (
                <div key={pageIndex} className="w-full shrink-0 px-1">
                  <div
                    className="grid gap-4"
                    style={{
                      gridTemplateColumns: `repeat(${slidesPerView}, minmax(0, 1fr))`,
                    }}
                  >
                    {pageReviews.map((review, reviewIndex) => (
                      <ReviewCard
                        key={`${review.id}-${pageIndex}-${reviewIndex}`}
                        review={review}
                        className="h-full text-left"
                      />
                    ))}
                  </div>
                </div>
              ))}
            </motion.div>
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
              {Array.from({ length: totalPages }).map((_, pageIndex) => (
                <button
                  key={pageIndex}
                  type="button"
                  onClick={() => goToPage(pageIndex)}
                  aria-label={`${pageIndex + 1} გვერდი`}
                  className={cn(
                    "h-2.5 w-2.5 cursor-pointer rounded-full border border-black transition-colors",
                    normalizedActiveIndex === pageIndex ? "bg-black" : "bg-white hover:bg-neutral-200",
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
