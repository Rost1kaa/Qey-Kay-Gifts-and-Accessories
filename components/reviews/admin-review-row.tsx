"use client";

import { Loader2, Trash2 } from "lucide-react";
import { useState } from "react";

import { StarRating } from "@/components/reviews/star-rating";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppLink } from "@/components/ui/AppLink";
import type { ReviewWithAuthor } from "@/lib/types";

interface AdminReviewRowProps {
  review: ReviewWithAuthor;
  onUpdate: (reviewId: string, input: { is_published?: boolean; admin_note?: string | null }) => Promise<void>;
  onDelete: (reviewId: string) => Promise<void>;
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleDateString("ka-GE", { year: "numeric", month: "2-digit", day: "2-digit" });
}

export function AdminReviewRow({ review, onUpdate, onDelete }: AdminReviewRowProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [note, setNote] = useState(review.admin_note ?? "");

  async function handleToggle(nextPublished: boolean) {
    setIsSaving(true);
    try {
      await onUpdate(review.id, { is_published: nextPublished });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleNoteSave() {
    setIsSaving(true);
    try {
      await onUpdate(review.id, { admin_note: note.trim() ? note.trim() : null });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    const confirmed = window.confirm("ნამდვილად გსურს შეფასების წაშლა?");
    if (!confirmed) {
      return;
    }

    setIsDeleting(true);
    try {
      await onDelete(review.id);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <article className="space-y-4 border border-neutral-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <StarRating value={review.rating} readOnly />
        <span className="text-xs uppercase tracking-[0.12em] text-neutral-600">{formatDate(review.created_at)}</span>
      </div>

      <p className="text-sm leading-7 text-black">{review.body}</p>

      <div className="flex flex-wrap items-center gap-3 text-sm text-neutral-600">
        <span>{review.user_full_name || review.user_email || "უცნობი მომხმარებელი"}</span>
        <AppLink href={`/admin/orders?orderId=${review.order_id}`} className="text-sm" variant="plain" tone="light">
          შეკვეთა #{review.order_id.slice(0, 8)}
        </AppLink>
        <span
          className={`inline-flex rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] ${
            review.is_published ? "border-black bg-black text-white" : "border-neutral-300 bg-white text-black"
          }`}
        >
          {review.is_published ? "გამოქვეყნებულია" : "დამალულია"}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-black">
          <input
            type="checkbox"
            checked={review.is_published}
            onChange={(event) => void handleToggle(event.target.checked)}
            className="h-4 w-4 cursor-pointer border-neutral-300 text-black focus:ring-black"
            disabled={isSaving || isDeleting}
          />
          Homepage-ზე გამოჩენა
        </label>

        {isSaving ? <Loader2 size={16} className="animate-spin text-neutral-500" /> : null}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="ადმინის შენიშვნა (არასავალდებულო)"
          disabled={isSaving || isDeleting}
        />
        <Button
          type="button"
          variant="outline-light"
          className="cursor-pointer"
          onClick={() => void handleNoteSave()}
          disabled={isSaving || isDeleting}
        >
          შენახვა
        </Button>
      </div>

      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline-light"
          className="cursor-pointer border-neutral-400 text-black hover:bg-black hover:text-white"
          onClick={() => void handleDelete()}
          disabled={isSaving || isDeleting}
        >
          <Trash2 size={15} />
          წაშლა
        </Button>
      </div>
    </article>
  );
}
