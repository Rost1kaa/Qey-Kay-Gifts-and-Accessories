import { StarRating } from "@/components/reviews/star-rating";
import type { ReviewWithAuthor } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ReviewCardProps {
  review: ReviewWithAuthor;
  className?: string;
}

function maskEmail(email: string) {
  const [name = "", domain = ""] = email.split("@");
  if (!name || !domain) {
    return "ანონიმური მომხმარებელი";
  }
  return `${name[0]}***@${domain}`;
}

export function ReviewCard({ review, className }: ReviewCardProps) {
  const author = review.user_full_name || (review.user_email ? maskEmail(review.user_email) : "ანონიმური მომხმარებელი");

  return (
    <article className={cn("rounded-xl border border-neutral-200 bg-white p-6 shadow-sm transition-shadow duration-300 hover:shadow-md", className)}>
      <StarRating value={review.rating} tone="gold" readOnly className="mb-3" />
      <p className="line-clamp-4 text-sm leading-7 text-black">{review.body}</p>
      <p className="mt-4 text-xs uppercase tracking-[0.12em] text-neutral-600">{author}</p>
    </article>
  );
}
