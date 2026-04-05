"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { useCookieConsent } from "@/components/providers/cookie-consent-provider";
import { pageview } from "@/lib/analytics/gtag";

export function AnalyticsProvider() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { canUseAnalytics, isReady } = useCookieConsent();

  useEffect(() => {
    if (!isReady || !canUseAnalytics || !pathname || pathname.startsWith("/admin")) {
      return;
    }

    const search = searchParams?.toString();
    const url = search ? `${pathname}?${search}` : pathname;
    pageview(url);
  }, [canUseAnalytics, isReady, pathname, searchParams]);

  return null;
}
