import { StarRating } from "@/components/reviews/star-rating";
import { requireAuthenticatedUser } from "@/lib/auth/guards";
import { getRepository } from "@/lib/data/repository";

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString("ka-GE", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

export default async function AccountReviewsPage() {
  const user = await requireAuthenticatedUser("/register");
  const reviews = await getRepository().listReviewsByUser(user.id);

  return (
    <div className="space-y-5">
      <header className="border-b border-neutral-200 pb-4">
        <h1 className="font-editorial text-4xl text-black">შეფასებები</h1>
      </header>

      {reviews.length === 0 ? (
        <div className="border border-dashed border-neutral-300 bg-white p-8 text-sm text-neutral-600">
          შეფასებები ჯერ არ გაქვს.
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => (
            <article key={review.id} className="border border-neutral-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <StarRating value={review.rating} readOnly />
                <span className="text-xs uppercase tracking-[0.12em] text-neutral-600">{formatDate(review.created_at)}</span>
              </div>
              <p className="mt-3 text-sm leading-7 text-black">{review.body}</p>
              <div className="mt-3">
                <span
                  className={`inline-flex rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] ${
                    review.is_published ? "border-black bg-black text-white" : "border-neutral-300 bg-white text-black"
                  }`}
                >
                  {review.is_published ? "გამოქვეყნებულია" : "მოლოდინში"}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
