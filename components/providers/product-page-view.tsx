"use client";

import { useEffect } from "react";

import { getOrCreateAnonId } from "@/lib/analytics/anon-id";

interface ProductPageViewProps {
  path: string;
  productId: string;
}

export function ProductPageView({ path, productId }: ProductPageViewProps) {
  useEffect(() => {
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
  }, [path, productId]);

  return null;
}
