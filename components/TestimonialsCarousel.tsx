import { getCachedPublishedReviews } from "@/lib/data/cached";

import { TestimonialsMarquee } from "@/components/home/TestimonialsMarquee";

export async function TestimonialsCarousel() {
  const reviews = await getCachedPublishedReviews();

  return <TestimonialsMarquee reviews={reviews} />;
}
