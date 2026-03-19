"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import ReCAPTCHA from "react-google-recaptcha";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input, textareaClassName } from "@/components/ui/input";
import { publicEnv } from "@/lib/public-env";
import { contactFormSchema } from "@/lib/validation";

type ContactFormValues = z.infer<typeof contactFormSchema>;

interface ContactResponse {
  success?: boolean;
  message?: string;
  error?: string;
}

export function ContactForm() {
  const recaptchaRef = useRef<ReCAPTCHA | null>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      message: "",
    },
  });

  const recaptchaSiteKey = publicEnv.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;

  function resetCaptcha() {
    recaptchaRef.current?.reset();
    setCaptchaToken(null);
  }

  async function onSubmit(values: ContactFormValues) {
    setServerError(null);
    setSuccessMessage(null);

    if (!recaptchaSiteKey || !captchaToken) {
      setServerError("CAPTCHA ვერიფიკაცია სავალდებულოა.");
      return;
    }

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...values,
          token: captchaToken,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as ContactResponse;

      if (!response.ok || !payload.success) {
        throw new Error(payload.error || "შეტყობინების გაგზავნა ვერ მოხერხდა.");
      }

      form.reset();
      resetCaptcha();
      setSuccessMessage(payload.message || "შეტყობინება წარმატებით გაიგზავნა");
    } catch (error) {
      setServerError(error instanceof Error ? error.message : "შეტყობინების გაგზავნა ვერ მოხერხდა.");
      resetCaptcha();
    }
  }

  const {
    formState: { errors, isSubmitting },
  } = form;

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5 border border-neutral-200 bg-white p-6 sm:p-7">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block space-y-1 text-sm text-[#111111]">
          <span>სახელი</span>
          <Input {...form.register("firstName")} placeholder="შეიყვანე სახელი" />
          {errors.firstName ? <p className="text-sm text-red-700">{errors.firstName.message}</p> : null}
        </label>

        <label className="block space-y-1 text-sm text-[#111111]">
          <span>გვარი</span>
          <Input {...form.register("lastName")} placeholder="შეიყვანე გვარი" />
          {errors.lastName ? <p className="text-sm text-red-700">{errors.lastName.message}</p> : null}
        </label>
      </div>

      <label className="block space-y-1 text-sm text-[#111111]">
        <span>ელფოსტა</span>
        <Input type="email" {...form.register("email")} placeholder="მაგ: qetigogichadze@yahoo.com" />
        {errors.email ? <p className="text-sm text-red-700">{errors.email.message}</p> : null}
      </label>

      <label className="block space-y-1 text-sm text-[#111111]">
        <span>ტექსტი</span>
        <textarea
          {...form.register("message")}
          className={textareaClassName}
          placeholder="მოგვწერე, რასთან დაკავშირებით გვიკავშირდები"
        />
        {errors.message ? <p className="text-sm text-red-700">{errors.message.message}</p> : null}
      </label>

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
      {successMessage ? <p className="text-sm text-emerald-700">{successMessage}</p> : null}

      <Button type="submit" variant="primary" disabled={isSubmitting} className="uppercase tracking-[0.12em]">
        {isSubmitting ? "იტვირთება..." : "გაგზავნა"}
      </Button>
    </form>
  );
}
