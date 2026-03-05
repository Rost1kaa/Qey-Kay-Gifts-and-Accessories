"use client";

import { useMemo } from "react";
import { useReducedMotion } from "framer-motion";
import type { CSSProperties } from "react";

import { ReviewCard } from "@/components/reviews/review-card";
import type { ReviewWithAuthor } from "@/lib/types";

interface TestimonialsMarqueeProps {
  reviews: ReviewWithAuthor[];
}

function buildLoopItems<T>(items: T[]) {
  if (items.length === 0) {
    return [] as T[];
  }

  if (items.length === 1) {
    return [...items, ...items, ...items];
  }

  return [...items, ...items];
}

function getMarqueeDurationSeconds(itemCount: number) {
  return Math.min(60, Math.max(35, itemCount * 5));
}

export function TestimonialsMarquee({ reviews }: TestimonialsMarqueeProps) {
  const reduceMotion = useReducedMotion();
  const loopItems = useMemo(() => buildLoopItems(reviews), [reviews]);
  const durationSeconds = getMarqueeDurationSeconds(Math.max(reviews.length, 1));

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

  if (reduceMotion || reviews.length < 3) {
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

      <div className="testimonial-marquee group relative mx-auto mt-10 overflow-hidden">
        <div
          className="testimonial-marquee-track flex w-max items-stretch gap-5"
          style={
            {
              "--testimonials-marquee-duration": `${durationSeconds}s`,
            } as CSSProperties
          }
        >
          {loopItems.map((review, index) => (
            <ReviewCard
              key={`${review.id}-${index}`}
              review={review}
              className="h-full w-[82vw] max-w-[340px] shrink-0 text-left md:w-[330px] xl:w-[350px]"
            />
          ))}
        </div>

        <div className="pointer-events-none absolute inset-y-0 left-0 w-12 bg-gradient-to-r from-white to-transparent md:w-20" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-gradient-to-l from-white to-transparent md:w-20" />
      </div>
    </section>
  );
}
