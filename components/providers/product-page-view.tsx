"use client";

import { useEffect } from "react";

import { useCookieConsent } from "@/components/providers/cookie-consent-provider";
import { getOrCreateAnonId } from "@/lib/analytics/anon-id";

interface ProductPageViewProps {
  path: string;
  productId: string;
}

export function ProductPageView({ path, productId }: ProductPageViewProps) {
  const { canUseAnalytics, isReady } = useCookieConsent();

  useEffect(() => {
    if (!isReady || !canUseAnalytics) {
      return;
    }

    void fetch("/api/page-view", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        path,
        productId,
        anonId: getOrCreateAnonId(),
      }),
    });
  }, [canUseAnalytics, isReady, path, productId]);

  return null;
}
