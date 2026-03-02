"use client";

import { useState } from "react";

import { StarRating } from "@/components/reviews/star-rating";
import { Button } from "@/components/ui/button";
import { textareaClassName } from "@/components/ui/input";

interface ReviewSubmitFormProps {
  orderId: string;
  onSubmitted?: () => void;
}

export function ReviewSubmitForm({ orderId, onSubmitted }: ReviewSubmitFormProps) {
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setMessage(null);
    setError(null);

    try {
      const response = await fetch("/api/account/reviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderId,
          rating,
          body,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as { error?: string };

      if (!response.ok) {
        setError(payload.error || "შეფასების გაგზავნა ვერ შესრულდა.");
        return;
      }

      setMessage("შეფასება გაგზავნილია. გამოჩნდება მხოლოდ ადმინისტრატორის დადასტურების შემდეგ.");
      setBody("");
      onSubmitted?.();
    } catch {
      setError("ქსელური შეცდომა. სცადე ხელახლა.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 border border-neutral-200 bg-white p-5">
      <div className="space-y-1">
        <p className="text-sm font-medium text-black">შეაფასე შეკვეთა</p>
        <StarRating value={rating} onChange={setRating} />
      </div>

      <label className="block space-y-1 text-sm text-black">
        <span>მიმოხილვა</span>
        <textarea
          className={textareaClassName}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          placeholder="მოგვწერე რა მოგეწონა ამ შეკვეთაში"
          required
          minLength={8}
        />
      </label>

      {message ? <p className="text-sm text-black">{message}</p> : null}
      {error ? <p className="text-sm text-black">{error}</p> : null}

      <Button type="submit" variant="primary" disabled={submitting || body.trim().length < 8}>
        {submitting ? "იტვირთება..." : "შეფასების გაგზავნა"}
      </Button>
    </form>
  );
}
