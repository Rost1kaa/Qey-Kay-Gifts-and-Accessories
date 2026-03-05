"use client";

import { useState } from "react";

import { AdminReviewRow } from "@/components/reviews/admin-review-row";
import type { ReviewWithAuthor } from "@/lib/types";

interface AdminReviewsManagerProps {
  initialReviews: ReviewWithAuthor[];
}

export function AdminReviewsManager({ initialReviews }: AdminReviewsManagerProps) {
  const [reviews, setReviews] = useState(initialReviews);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleUpdate(
    reviewId: string,
    input: { is_published?: boolean; admin_note?: string | null; body?: string; rating?: number },
  ) {
    setError(null);
    setSuccess(null);

    const response = await fetch(`/api/admin/reviews/${reviewId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    });

    const payload = (await response.json().catch(() => ({}))) as { review?: ReviewWithAuthor; error?: string };

    if (!response.ok || !payload.review) {
      setError(payload.error || "განახლება ვერ შესრულდა.");
      throw new Error(payload.error || "Update failed");
    }

    setReviews((prev) => prev.map((entry) => (entry.id === reviewId ? payload.review! : entry)));
    setSuccess("შეფასება განახლდა.");
  }

  async function handleDelete(reviewId: string) {
    setError(null);
    setSuccess(null);

    const response = await fetch(`/api/admin/reviews/${reviewId}`, {
      method: "DELETE",
    });

    const payload = (await response.json().catch(() => ({}))) as { error?: string };

    if (!response.ok) {
      setError(payload.error || "წაშლა ვერ შესრულდა.");
      throw new Error(payload.error || "Delete failed");
    }

    setReviews((prev) => prev.filter((entry) => entry.id !== reviewId));
    setSuccess("შეფასება წაიშალა.");
  }

  return (
    <section className="space-y-4">
      {error ? <p className="text-sm text-black">{error}</p> : null}
      {success ? <p className="text-sm text-black">{success}</p> : null}

      {reviews.length === 0 ? (
        <div className="border border-dashed border-neutral-300 bg-white p-8 text-sm text-neutral-600">
          შეფასებები ჯერ არ არის დამატებული.
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => (
            <AdminReviewRow key={review.id} review={review} onUpdate={handleUpdate} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </section>
  );
}
