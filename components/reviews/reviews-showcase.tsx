"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { ReviewCard } from "@/components/reviews/review-card";
import { Button } from "@/components/ui/button";
import type { ReviewWithAuthor } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ReviewsShowcaseProps {
  reviews: ReviewWithAuthor[];
}

function normalizeIndex(index: number, length: number) {
  if (length <= 0) {
    return 0;
  }

  return ((index % length) + length) % length;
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

export function ReviewsShowcase({ reviews }: ReviewsShowcaseProps) {
  const shouldUseSlider = reviews.length >= 4;

  const [slidesPerView, setSlidesPerView] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [isAnimating, setIsAnimating] = useState(true);
  const [activeIndex, setActiveIndex] = useState(reviews.length);

  useEffect(() => {
    function syncViewport() {
      setSlidesPerView(getSlidesPerView(window.innerWidth));
    }

    syncViewport();
    window.addEventListener("resize", syncViewport);
    return () => window.removeEventListener("resize", syncViewport);
  }, []);

  useEffect(() => {
    if (!shouldUseSlider || isPaused) {
      return;
    }

    const interval = window.setInterval(() => {
      setActiveIndex((current) => current + 1);
    }, 5000);

    return () => window.clearInterval(interval);
  }, [isPaused, shouldUseSlider]);

  const deck = useMemo(() => {
    if (!shouldUseSlider) {
      return reviews;
    }

    return [...reviews, ...reviews, ...reviews];
  }, [reviews, shouldUseSlider]);

  const realIndex = normalizeIndex(activeIndex - reviews.length, reviews.length);
  const totalPages = Math.max(1, Math.ceil(reviews.length / slidesPerView));
  const activePage = Math.min(totalPages - 1, Math.floor(realIndex / slidesPerView));

  function goNext() {
    setActiveIndex((current) => current + 1);
  }

  function goPrev() {
    setActiveIndex((current) => current - 1);
  }

  function goToPage(pageIndex: number) {
    const target = pageIndex * slidesPerView;
    setActiveIndex(reviews.length + target);
  }

  function handleTransitionEnd() {
    if (!shouldUseSlider || reviews.length === 0) {
      return;
    }

    if (activeIndex >= reviews.length * 2) {
      setIsAnimating(false);
      setActiveIndex(reviews.length);
      return;
    }

    if (activeIndex < reviews.length) {
      setIsAnimating(false);
      setActiveIndex(reviews.length + realIndex);
    }
  }

  useEffect(() => {
    if (isAnimating) {
      return;
    }

    const timer = window.setTimeout(() => {
      setIsAnimating(true);
    }, 40);

    return () => window.clearTimeout(timer);
  }, [isAnimating]);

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
          <div className="relative overflow-hidden">
            <div
              className="-mx-2 flex"
              style={{
                transform: `translateX(-${(activeIndex * 100) / slidesPerView}%)`,
                transition: isAnimating ? "transform 500ms ease" : "none",
              }}
              onTransitionEnd={handleTransitionEnd}
            >
              {deck.map((review, index) => (
                <div key={`${review.id}-${index}`} className="px-2" style={{ flex: `0 0 ${100 / slidesPerView}%` }}>
                  <ReviewCard review={review} className="h-full text-left" />
                </div>
              ))}
            </div>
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
                    activePage === pageIndex ? "bg-black" : "bg-white hover:bg-neutral-200",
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
