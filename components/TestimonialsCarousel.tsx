import { getCachedPublishedReviews } from "@/lib/data/cached";

import { TestimonialsCarouselClient } from "@/components/testimonials-carousel-client";

export async function TestimonialsCarousel() {
  const reviews = await getCachedPublishedReviews(12);

  return <TestimonialsCarouselClient reviews={reviews} />;
}
