"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { getOrCreateAnonId } from "@/lib/analytics/anon-id";

export function PageViewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/api") || pathname.startsWith("/admin")) {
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
  }, [pathname, searchParams]);

  return null;
}
