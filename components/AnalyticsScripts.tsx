"use client";

import Script from "next/script";

import { useCookieConsent } from "@/components/providers/cookie-consent-provider";

interface AnalyticsScriptsProps {
  measurementId?: string;
}

export function AnalyticsScripts({ measurementId }: AnalyticsScriptsProps) {
  const { canUseAnalytics, isReady } = useCookieConsent();

  if (!measurementId || !isReady || !canUseAnalytics) {
    return null;
  }

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`} strategy="afterInteractive" />
      <Script id="ga-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          window.gtag = gtag;
          gtag('js', new Date());
          gtag('config', '${measurementId}', {
            anonymize_ip: true,
            send_page_view: false
          });
        `}
      </Script>
    </>
  );
}
