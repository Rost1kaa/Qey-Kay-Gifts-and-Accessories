"use client";

import { nanoid } from "nanoid";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

const ANON_KEY = "qey_anon_id";

function getAnonId() {
  const existing = localStorage.getItem(ANON_KEY);
  if (existing) {
    return existing;
  }

  const generated = nanoid(12);
  localStorage.setItem(ANON_KEY, generated);
  return generated;
}

export function PageViewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!pathname || pathname.startsWith("/api") || pathname.startsWith("/admin")) {
      return;
    }

    const anonId = getAnonId();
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
