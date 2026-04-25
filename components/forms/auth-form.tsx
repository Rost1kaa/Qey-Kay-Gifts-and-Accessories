"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Eye, EyeOff, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import ReCAPTCHA from "react-google-recaptcha";
import { z } from "zod";

import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { AppLink } from "@/components/ui/AppLink";
import { normalizeAuthRedirectPath } from "@/lib/auth/redirect";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { isSupabaseBrowserConfigured, publicEnv } from "@/lib/public-env";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { loginSchema, signupSchema } from "@/lib/validation";

type Mode = "login" | "signup";

interface AuthFormProps {
  mode: Mode;
}

const schemaByMode: Record<Mode, typeof loginSchema | typeof signupSchema> = {
  login: loginSchema,
  signup: signupSchema,
};

type LoginValues = z.infer<typeof loginSchema>;
type SignupValues = z.infer<typeof signupSchema>;
type Values = LoginValues & Partial<SignupValues>;

function getAuthOrigin() {
  const origin = typeof window !== "undefined" ? window.location.origin : publicEnv.NEXT_PUBLIC_SITE_URL;
  return origin.replace(/\/$/, "");
}

function getAuthCallbackUrl(nextPath = "/account") {
  const callbackUrl = new URL("/auth/callback", getAuthOrigin());
  callbackUrl.searchParams.set("next", nextPath);
  return callbackUrl.toString();
}

function GoogleIcon() {
  return (
    <span className="inline-flex h-5 w-5 items-center justify-center" aria-hidden="true">
      <svg viewBox="0 0 24 24" className="h-5 w-5">
        <path
          fill="#EA4335"
          d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6 0-3.3 2.7-6 5.9-6 1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.6 14.6 2.7 12 2.7 6.9 2.7 2.8 6.8 2.8 12S6.9 21.3 12 21.3c6.9 0 9.1-4.8 9.1-7.2 0-.5 0-.9-.1-1.3H12z"
        />
        <path
          fill="#34A853"
          d="M3.9 7.5l3.2 2.3C7.9 8.1 9.8 6.7 12 6.7c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.6 14.6 2.7 12 2.7 8 2.7 4.6 5 3 8.4l.9-.9z"
        />
        <path
          fill="#FBBC05"
          d="M12 21.3c2.5 0 4.7-.8 6.3-2.3l-2.9-2.3c-.8.6-1.9 1.1-3.4 1.1-3.9 0-5.2-2.6-5.4-3.9l-3.1 2.4C5 19.2 8.2 21.3 12 21.3z"
        />
        <path
          fill="#4285F4"
          d="M21.1 14.1c.1-.4.1-.8.1-1.3s0-.9-.1-1.3H12v2.5h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.2 0-5.9-2.7-5.9-6 0-1 .2-2 .7-2.8L3.9 7.5C3.1 8.9 2.8 10.4 2.8 12c0 5.2 4.1 9.3 9.2 9.3 6.9 0 9.1-4.8 9.1-7.2z"
        />
      </svg>
    </span>
  );
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const recaptchaRef = useRef<ReCAPTCHA | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [passwordValue, setPasswordValue] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const form = useForm<Values>({
    resolver: zodResolver(schemaByMode[mode]),
    defaultValues: {
      email: "",
      password: "",
      firstName: "",
      lastName: "",
    },
  });

  const passwordField = form.register("password");
  const recaptchaSiteKey = publicEnv.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;
  const redirectTo = normalizeAuthRedirectPath(searchParams.get("redirect"));

  useEffect(() => {
    if (!success) {
      return;
    }

    const timeoutId = window.setTimeout(() => setSuccess(null), 6000);

    return () => window.clearTimeout(timeoutId);
  }, [success]);

  function resetCaptcha() {
    recaptchaRef.current?.reset();
    setCaptchaToken(null);
  }

  async function verifyRecaptcha(token: string) {
    const response = await fetch("/api/auth/verify-recaptcha", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ token }),
    });

    const payload = (await response.json().catch(() => ({}))) as { success?: boolean; error?: string };

    if (!response.ok || !payload.success) {
      throw new Error(payload.error || "CAPTCHA ვერ დადასტურდა.");
    }
  }

  async function onSubmit(values: Values) {
    setServerError(null);
    setSuccess(null);

    if (!recaptchaSiteKey || !captchaToken) {
      setServerError("CAPTCHA ვერიფიკაცია სავალდებულოა.");
      return;
    }

    if (!isSupabaseBrowserConfigured) {
      setServerError("ავტორიზაციის სერვისი დროებით მიუწვდომელია.");
      return;
    }

    setIsSubmitting(true);

    try {
      await verifyRecaptcha(captchaToken);
      const client = createSupabaseBrowserClient();

      if (mode === "login") {
        const { error } = await client.auth.signInWithPassword({
          email: values.email,
          password: values.password,
        });

        if (error) {
          setServerError("შესვლა ვერ განხორციელდა. გადაამოწმე მონაცემები.");
          resetCaptcha();
          return;
        }

        router.push(redirectTo);
        router.refresh();
        return;
      }

      const fullName = [values.firstName?.trim(), values.lastName?.trim()].filter(Boolean).join(" ");
      const { error } = await client.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          emailRedirectTo: getAuthCallbackUrl(redirectTo),
          data: {
            full_name: fullName,
            first_name: values.firstName?.trim(),
            last_name: values.lastName?.trim(),
          },
        },
      });

      if (error) {
        setServerError("რეგისტრაცია ვერ განხორციელდა. სცადე ხელახლა.");
        resetCaptcha();
        return;
      }

      form.reset();
      setPasswordValue("");
      setSuccess("შეამოწმეთ ელფოსტა დასადასტურებლად.");
      resetCaptcha();
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "შეცდომა დაფიქსირდა. სცადე ხელახლა.");
      resetCaptcha();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleGoogleSignIn() {
    setServerError(null);

    if (!isSupabaseBrowserConfigured) {
      setServerError("ავტორიზაციის სერვისი დროებით მიუწვდომელია.");
      return;
    }

    setIsGoogleSubmitting(true);
    try {
      const client = createSupabaseBrowserClient();
      const { error } = await client.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: getAuthCallbackUrl(redirectTo),
        },
      });

      if (error) {
        setServerError("Google ავტორიზაცია ვერ დაიწყო. სცადე ხელახლა.");
      }
    } finally {
      setIsGoogleSubmitting(false);
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 border border-[#ececec] bg-white p-6 sm:p-7">
      {mode === "signup" ? (
        <>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block space-y-1 text-sm text-[#111111]">
              <span>სახელი</span>
              <Input {...form.register("firstName")} placeholder="შეიყვანე სახელი" autoComplete="given-name" />
            </label>

            <label className="block space-y-1 text-sm text-[#111111]">
              <span>გვარი</span>
              <Input {...form.register("lastName")} placeholder="შეიყვანე გვარი" autoComplete="family-name" />
            </label>
          </div>
        </>
      ) : null}

      <label className="block space-y-1 text-sm text-[#111111]">
        <span>იმეილი</span>
        <Input type="email" {...form.register("email")} placeholder="მაგ: email@example.com" />
      </label>

      <label className="block space-y-1 text-sm text-[#111111]">
        <span>პაროლი</span>
        <div className="relative">
          <Input
            type={showPassword ? "text" : "password"}
            {...passwordField}
            placeholder="შეიყვანე პაროლი"
            className="pr-11"
            onChange={(event) => {
              passwordField.onChange(event);
              setPasswordValue(event.target.value);
            }}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setShowPassword((current) => !current)}
            className="absolute inset-y-0 right-0 h-full w-11 border-transparent text-[#555555] hover:bg-transparent hover:text-black"
            aria-label={showPassword ? "პაროლის დამალვა" : "პაროლის ჩვენება"}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </Button>
        </div>

        {mode === "signup" ? <PasswordStrength value={passwordValue} className="pt-2" /> : null}
      </label>

      {mode === "login" ? (
        <div className="text-right">
          <AppLink href="/forgot-password" className="text-sm text-black hover:text-black hover:underline">
            დაგავიწყდათ პაროლი?
          </AppLink>
        </div>
      ) : null}

      <div className="space-y-2">
        <p className="text-sm text-[#111111]">უსაფრთხოების გადამოწმება</p>
        {recaptchaSiteKey ? (
          <ReCAPTCHA
            ref={recaptchaRef}
            sitekey={recaptchaSiteKey}
            onChange={(token: string | null) => setCaptchaToken(token)}
            onExpired={() => setCaptchaToken(null)}
            onErrored={() => setCaptchaToken(null)}
          />
        ) : (
          <p className="text-xs text-[#555555]">
            reCAPTCHA არ არის კონფიგურირებული. დაამატე `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`.
          </p>
        )}
      </div>

      {serverError ? <p className="text-sm text-red-700">{serverError}</p> : null}
      {success ? (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 top-4 z-[80] w-[calc(100vw-2rem)] max-w-sm border border-neutral-200 bg-white p-4 text-sm text-neutral-700 shadow-[0_18px_45px_rgba(15,23,42,0.14)] ring-1 ring-black/5 sm:right-6 sm:top-6"
          style={{ animation: "registration-toast-in 240ms ease-out" }}
        >
          <style>
            {`@keyframes registration-toast-in {
              from { opacity: 0; transform: translateY(-8px) scale(0.98); }
              to { opacity: 1; transform: translateY(0) scale(1); }
            }`}
          </style>
          <div className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 animate-pulse items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-neutral-950">ანგარიში შეიქმნა</p>
              <p className="mt-1 leading-6">{success}</p>
            </div>
            <button
              type="button"
              onClick={() => setSuccess(null)}
              className="-mr-1 -mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center text-neutral-400 transition-colors hover:text-neutral-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20"
              aria-label="შეტყობინების დახურვა"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      <Button type="submit" variant="primary" fullWidth disabled={isSubmitting} className="uppercase tracking-[0.12em]">
        {isSubmitting ? "იტვირთება..." : mode === "login" ? "შესვლა" : "რეგისტრაცია"}
      </Button>

      <div className="flex items-center gap-3 text-xs text-[#777777]">
        <span className="h-px flex-1 bg-[#e5e5e5]" />
        <span>ან</span>
        <span className="h-px flex-1 bg-[#e5e5e5]" />
      </div>

      <Button
        type="button"
        variant="outline-light"
        fullWidth
        onClick={handleGoogleSignIn}
        className="gap-2.5 tracking-[0.01em]"
        disabled={isGoogleSubmitting}
      >
        <GoogleIcon />
        <span>{isGoogleSubmitting ? "იტვირთება..." : "გაგრძელება Google-ით"}</span>
      </Button>
    </form>
  );
}
