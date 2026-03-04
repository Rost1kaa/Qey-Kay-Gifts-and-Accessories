"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isSupabaseBrowserConfigured, publicEnv } from "@/lib/public-env";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

function toResetPasswordRedirectUrl() {
  return `${publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")}/reset-password`;
}

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setError(null);

    if (!isSupabaseBrowserConfigured) {
      setError("ავტორიზაციის სერვისი დროებით მიუწვდომელია.");
      return;
    }

    setIsSubmitting(true);
    try {
      const client = createSupabaseBrowserClient();
      const { error: resetError } = await client.auth.resetPasswordForEmail(email, {
        redirectTo: toResetPasswordRedirectUrl(),
      });

      if (resetError) {
        setError("ბმულის გაგზავნა ვერ მოხერხდა. სცადეთ ხელახლა.");
        return;
      }

      setMessage("თუ ეს ელფოსტა არსებობს ჩვენს სისტემაში, პაროლის აღდგენის ბმული გამოგზავნილია.");
      setEmail("");
    } catch {
      setError("დაფიქსირდა შეცდომა. სცადეთ ხელახლა.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto mt-16 w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6">
      <div className="space-y-2 text-center">
        <h1 className="font-serif text-4xl text-black">პაროლის აღდგენა</h1>
        <p className="text-sm text-neutral-600">
          შეიყვანეთ თქვენი ელფოსტა და გამოგიგზავნით პაროლის აღდგენის ბმულს.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block space-y-1 text-sm text-black">
          <span>ელფოსტა</span>
          <Input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="მაგ: name@email.com"
          />
        </label>

        {message ? <p className="text-sm text-black">{message}</p> : null}
        {error ? <p className="text-sm text-black">{error}</p> : null}

        <Button type="submit" variant="primary" fullWidth disabled={isSubmitting}>
          {isSubmitting ? "იტვირთება..." : "ბმულის გაგზავნა"}
        </Button>
      </form>
    </div>
  );
}
