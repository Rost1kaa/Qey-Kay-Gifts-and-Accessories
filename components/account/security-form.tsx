"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

interface SecurityFormProps {
  userEmail: string;
}

export function SecurityForm({ userEmail }: SecurityFormProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setError(null);

    if (newPassword.length < 8) {
      setError("ახალი პაროლი მინიმუმ 8 სიმბოლო უნდა იყოს.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("ახალი პაროლი და დადასტურება არ ემთხვევა.");
      return;
    }

    setSaving(true);

    try {
      const client = createSupabaseBrowserClient();

      const verify = await client.auth.signInWithPassword({
        email: userEmail,
        password: currentPassword,
      });

      if (verify.error) {
        setError("მიმდინარე პაროლი არასწორია.");
        return;
      }

      const update = await client.auth.updateUser({ password: newPassword });
      if (update.error) {
        setError("პაროლის განახლება ვერ შესრულდა.");
        return;
      }

      setMessage("პაროლი წარმატებით განახლდა.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 border border-neutral-200 bg-white p-6">
      <label className="block space-y-1 text-sm text-black">
        <span>მიმდინარე პაროლი</span>
        <div className="relative">
          <Input
            type={showCurrent ? "text" : "password"}
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            className="pr-11"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute inset-y-0 right-0 h-full w-11 border-transparent"
            onClick={() => setShowCurrent((prev) => !prev)}
            aria-label={showCurrent ? "პაროლის დამალვა" : "პაროლის ჩვენება"}
          >
            {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
          </Button>
        </div>
      </label>

      <label className="block space-y-1 text-sm text-black">
        <span>ახალი პაროლი</span>
        <div className="relative">
          <Input
            type={showNew ? "text" : "password"}
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            className="pr-11"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute inset-y-0 right-0 h-full w-11 border-transparent"
            onClick={() => setShowNew((prev) => !prev)}
            aria-label={showNew ? "პაროლის დამალვა" : "პაროლის ჩვენება"}
          >
            {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
          </Button>
        </div>
        <PasswordStrength value={newPassword} />
      </label>

      <label className="block space-y-1 text-sm text-black">
        <span>დაადასტურე ახალი პაროლი</span>
        <div className="relative">
          <Input
            type={showConfirm ? "text" : "password"}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className="pr-11"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute inset-y-0 right-0 h-full w-11 border-transparent"
            onClick={() => setShowConfirm((prev) => !prev)}
            aria-label={showConfirm ? "პაროლის დამალვა" : "პაროლის ჩვენება"}
          >
            {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
          </Button>
        </div>
      </label>

      {message ? <p className="text-sm text-black">{message}</p> : null}
      {error ? <p className="text-sm text-black">{error}</p> : null}

      <Button type="submit" variant="primary" disabled={saving}>
        {saving ? "იტვირთება..." : "პაროლის განახლება"}
      </Button>
    </form>
  );
}
