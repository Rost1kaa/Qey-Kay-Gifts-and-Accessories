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

  async function handleUpdate(reviewId: string, input: { is_published?: boolean; admin_note?: string | null }) {
    setError(null);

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
  }

  async function handleDelete(reviewId: string) {
    setError(null);

    const response = await fetch(`/api/admin/reviews/${reviewId}`, {
      method: "DELETE",
    });

    const payload = (await response.json().catch(() => ({}))) as { error?: string };

    if (!response.ok) {
      setError(payload.error || "წაშლა ვერ შესრულდა.");
      throw new Error(payload.error || "Delete failed");
    }

    setReviews((prev) => prev.filter((entry) => entry.id !== reviewId));
  }

  return (
    <section className="space-y-4">
      {error ? <p className="text-sm text-black">{error}</p> : null}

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
