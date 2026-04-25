"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { useCookieConsent } from "@/components/providers/cookie-consent-provider";
import { getOrCreateAnonId } from "@/lib/analytics/anon-id";

export function PageViewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { canUseAnalytics, isReady } = useCookieConsent();

  useEffect(() => {
    if (!isReady || !canUseAnalytics || !pathname || pathname.startsWith("/api") || pathname.startsWith("/admin")) {
      return;
    }

    const anonId = getOrCreateAnonId();
    const search = searchParams?.toString();
    const fullPath = search ? `${pathname}?${search}` : pathname;

    void fetch("/api/page-view", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        path: fullPath,
        anonId,
      }),
    });
  }, [canUseAnalytics, isReady, pathname, searchParams]);

  return null;
}
