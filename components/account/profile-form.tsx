"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Profile } from "@/lib/types";

interface ProfileFormProps {
  profile: Profile | null;
  userEmail: string;
}

export function ProfileForm({ profile, userEmail }: ProfileFormProps) {
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [locationText, setLocationText] = useState(profile?.location_text ?? "");
  const [email, setEmail] = useState(userEmail);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);

    try {
      const response = await fetch("/api/account/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          full_name: fullName.trim() || null,
          phone: phone.trim() || null,
          location_text: locationText.trim() || null,
          email: email.trim(),
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as { error?: string; requireEmailConfirm?: boolean };

      if (!response.ok) {
        setError(payload.error || "პროფილის განახლება ვერ შესრულდა.");
        return;
      }

      setMessage(
        payload.requireEmailConfirm
          ? "პროფილი განახლდა. საჭიროა ელფოსტის დადასტურება."
          : "პროფილი წარმატებით განახლდა.",
      );
    } catch {
      setError("ქსელური შეცდომა. სცადე ხელახლა.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 border border-neutral-200 bg-white p-6">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="space-y-1 text-sm text-black">
          <span>სრული სახელი</span>
          <Input value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="შეიყვანე სახელი" />
        </label>

        <label className="space-y-1 text-sm text-black">
          <span>ტელეფონი</span>
          <Input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="მაგ: +995 5XX XX XX XX" />
        </label>
      </div>

      <label className="space-y-1 text-sm text-black">
        <span>მისამართი / ლოკაცია</span>
        <Input
          value={locationText}
          onChange={(event) => setLocationText(event.target.value)}
          placeholder="ქალაქი, ქუჩა, დამატებითი ინფორმაცია"
        />
      </label>

      <label className="space-y-1 text-sm text-black">
        <span>ელფოსტა</span>
        <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
      </label>

      {message ? <p className="text-sm text-black">{message}</p> : null}
      {error ? <p className="text-sm text-black">{error}</p> : null}

      <Button type="submit" variant="primary" disabled={saving}>
        {saving ? "იტვირთება..." : "შენახვა"}
      </Button>
    </form>
  );
}
