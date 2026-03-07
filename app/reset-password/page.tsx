"use client";

import { Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isSupabaseBrowserConfigured } from "@/lib/public-env";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = useMemo(() => !isLoadingSession && !isSubmitting, [isLoadingSession, isSubmitting]);

  useEffect(() => {
    let isMounted = true;

    async function bootstrapRecoverySession() {
      if (!isSupabaseBrowserConfigured) {
        if (!isMounted) {
          return;
        }
        setError("ავტორიზაციის სერვისი დროებით მიუწვდომელია.");
        setIsLoadingSession(false);
        return;
      }

      const client = createSupabaseBrowserClient();

      try {
        const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
        const accessToken = hash.get("access_token");
        const refreshToken = hash.get("refresh_token");

        if (accessToken && refreshToken) {
          await client.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          window.history.replaceState({}, "", "/reset-password");
        } else {
          const query = new URLSearchParams(window.location.search);
          const code = query.get("code");
          if (code) {
            await client.auth.exchangeCodeForSession(code);
            window.history.replaceState({}, "", "/reset-password");
          }
        }

        const { data, error: userError } = await client.auth.getUser();
        if (userError || !data.user) {
          router.replace("/login");
          return;
        }

        if (!isMounted) {
          return;
        }
        setEmail(data.user.email ?? "");
      } catch {
        if (!isMounted) {
          return;
        }
        setError("აღდგენის ბმული არასწორია ან ვადაგასულია.");
      } finally {
        if (isMounted) {
          setIsLoadingSession(false);
        }
      }
    }

    void bootstrapRecoverySession();

    return () => {
      isMounted = false;
    };
  }, [router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    if (newPassword.length < 8) {
      setError("ახალი პაროლი მინიმუმ 8 სიმბოლო უნდა იყოს.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("პაროლები არ ემთხვევა.");
      return;
    }

    if (!isSupabaseBrowserConfigured) {
      setError("ავტორიზაციის სერვისი დროებით მიუწვდომელია.");
      return;
    }

    setIsSubmitting(true);
    try {
      const client = createSupabaseBrowserClient();
      const update = await client.auth.updateUser({ password: newPassword });

      if (update.error) {
        setError("პაროლის შეცვლა ვერ შესრულდა. სცადეთ ხელახლა.");
        return;
      }

      setMessage("პაროლი წარმატებით შეიცვალა.");
      await client.auth.signOut();
      setTimeout(() => {
        router.replace("/login");
        router.refresh();
      }, 1200);
    } catch {
      setError("დაფიქსირდა შეცდომა. სცადეთ ხელახლა.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto mt-16 w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-6">
      <div className="space-y-2 text-center">
        <h1 className="font-sans text-4xl text-black">პაროლის შეცვლა</h1>
        <p className="text-sm text-neutral-600">მიუთითეთ ახალი პაროლი და დაადასტურეთ.</p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block space-y-1 text-sm text-black">
          <span>ელფოსტა</span>
          <Input
            type="email"
            value={email}
            disabled
            className="cursor-not-allowed border-neutral-200 bg-neutral-100 text-neutral-600"
          />
        </label>

        <label className="block space-y-1 text-sm text-black">
          <span>ახალი პაროლი</span>
          <div className="relative">
            <Input
              type={showNewPassword ? "text" : "password"}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className="pr-11"
              placeholder="შეიყვანეთ ახალი პაროლი"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setShowNewPassword((current) => !current)}
              className="absolute inset-y-0 right-0 h-full w-11 border-transparent hover:bg-transparent"
              aria-label={showNewPassword ? "პაროლის დამალვა" : "პაროლის ჩვენება"}
            >
              {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </Button>
          </div>
          <PasswordStrength value={newPassword} className="pt-2" />
        </label>

        <label className="block space-y-1 text-sm text-black">
          <span>გაიმეორეთ პაროლი</span>
          <div className="relative">
            <Input
              type={showConfirmPassword ? "text" : "password"}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="pr-11"
              placeholder="გაიმეორეთ ახალი პაროლი"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setShowConfirmPassword((current) => !current)}
              className="absolute inset-y-0 right-0 h-full w-11 border-transparent hover:bg-transparent"
              aria-label={showConfirmPassword ? "პაროლის დამალვა" : "პაროლის ჩვენება"}
            >
              {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </Button>
          </div>
        </label>

        {message ? <p className="text-sm text-black">{message}</p> : null}
        {error ? <p className="text-sm text-black">{error}</p> : null}

        <Button type="submit" variant="primary" fullWidth disabled={!canSubmit}>
          {isLoadingSession ? "იტვირთება..." : isSubmitting ? "იტვირთება..." : "პაროლის შეცვლა"}
        </Button>
      </form>
    </div>
  );
}

