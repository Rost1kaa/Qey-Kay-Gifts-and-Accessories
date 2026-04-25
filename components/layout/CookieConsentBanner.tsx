"use client";

import { X } from "lucide-react";
import { usePathname } from "next/navigation";

import { useCookieConsent } from "@/components/providers/cookie-consent-provider";
import { AppLink } from "@/components/ui/AppLink";
import { Button } from "@/components/ui/button";

export function CookieConsentBanner() {
  const pathname = usePathname();
  const { isReady, showBanner, acceptAll, acceptNecessaryOnly, reject, dismiss } = useCookieConsent();

  if (!isReady || !showBanner || pathname?.startsWith("/admin")) {
    return null;
  }

  return (
    <div className="fixed inset-x-4 bottom-4 z-50 flex justify-center">
      <div className="w-full max-w-3xl rounded-2xl border border-neutral-200 bg-white p-5 shadow-[0_24px_60px_-32px_rgba(0,0,0,0.35)] sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-3">
            <div className="space-y-2">
              <h2 className="font-editorial text-3xl text-black">ქუქიების გამოყენება</h2>
              <p className="max-w-2xl text-sm leading-6 text-neutral-600 sm:text-base">
                ჩვენ ვიყენებთ აუცილებელ და სხვა ტიპის ქუქიებს, რათა უზრუნველვყოთ საიტის გამართული მუშაობა და
                გავაუმჯობესოთ თქვენი გამოცდილება.
              </p>
              <p className="max-w-2xl text-sm leading-6 text-neutral-500">
                აუცილებელი ქუქიები ყოველთვის აქტიურია. დამატებით შეგიძლიათ მართოთ ფუნქციური, ანალიტიკური და
                მარკეტინგული ქუქიები.
              </p>
            </div>

            <div className="text-sm text-neutral-500">
              <AppLink href="/privacy" className="font-medium underline underline-offset-4">
                დეტალურად
              </AppLink>
            </div>
          </div>

          <button
            type="button"
            onClick={dismiss}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-neutral-200 text-neutral-500 transition hover:border-black hover:text-black"
            aria-label="დახურვა"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <Button type="button" variant="primary" onClick={acceptAll}>
            ყველას დათანხმება
          </Button>
          <Button type="button" variant="outline-light" onClick={acceptNecessaryOnly}>
            მხოლოდ აუცილებელი
          </Button>
          <Button type="button" variant="ghost" onClick={reject} className="border border-neutral-200">
            არ ვეთანხმები
          </Button>
        </div>
      </div>
    </div>
  );
}
