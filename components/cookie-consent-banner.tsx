"use client";

import { X } from "lucide-react";
import { usePathname } from "next/navigation";

import { Button } from "@/components/ui/button";
import { useCookieConsent } from "@/components/providers/cookie-consent-provider";

export function CookieConsentBanner() {
  const pathname = usePathname();
  const { consent, isReady, accept, decline, dismiss } = useCookieConsent();

  if (!isReady || consent || pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <div className="fixed inset-x-4 bottom-4 z-50 sm:inset-x-auto sm:right-6 sm:w-full sm:max-w-md">
      <div className="rounded-lg border border-neutral-200 bg-white p-4 shadow-[0_24px_60px_-32px_rgba(0,0,0,0.35)]">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2">
            <h2 className="font-editorial text-2xl text-black">ქუქიების გამოყენება</h2>
            <p className="text-sm leading-6 text-neutral-600">
              ჩვენ ვიყენებთ აუცილებელ და ანალიტიკურ ქუქიებს, რათა საიტმა გამართულად იმუშაოს და გავაუმჯობესოთ
              თქვენი გამოცდილება.
            </p>
          </div>

          <button
            type="button"
            onClick={dismiss}
            className="inline-flex h-9 w-9 items-center justify-center border border-neutral-200 text-neutral-500 transition hover:border-black hover:text-black"
            aria-label="დახურვა"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <Button type="button" variant="primary" onClick={accept}>
            ვეთანხმები
          </Button>
          <Button type="button" variant="ghost" onClick={decline} className="border border-neutral-200">
            არ ვეთანხმები
          </Button>
        </div>
      </div>
    </div>
  );
}
