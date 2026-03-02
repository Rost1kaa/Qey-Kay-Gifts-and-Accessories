"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

import { publicEnv } from "@/lib/public-env";

interface RecaptchaFieldProps {
  onTokenChange: (token: string | null) => void;
}

declare global {
  interface Window {
    grecaptcha?: {
      render: (
        container: string | HTMLElement,
        parameters: {
          sitekey: string;
          callback?: (token: string) => void;
          "expired-callback"?: () => void;
          "error-callback"?: () => void;
        },
      ) => number;
    };
  }
}

export function RecaptchaField({ onTokenChange }: RecaptchaFieldProps) {
  const siteKey = publicEnv.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;
  const [isScriptReady, setIsScriptReady] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isRenderedRef = useRef(false);

  useEffect(() => {
    if (!siteKey || !isScriptReady || !containerRef.current || !window.grecaptcha || isRenderedRef.current) {
      return;
    }

    window.grecaptcha.render(containerRef.current, {
      sitekey: siteKey,
      callback: (token) => onTokenChange(token),
      "expired-callback": () => onTokenChange(null),
      "error-callback": () => onTokenChange(null),
    });
    isRenderedRef.current = true;
  }, [isScriptReady, onTokenChange, siteKey]);

  if (!siteKey) {
    return (
      <p className="text-xs text-[#555555]">
        reCAPTCHA არ არის კონფიგურირებული. დაამატე `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <Script
        src="https://www.google.com/recaptcha/api.js?render=explicit"
        strategy="afterInteractive"
        onLoad={() => setIsScriptReady(true)}
      />
      <div ref={containerRef} className="overflow-hidden" />
    </div>
  );
}
