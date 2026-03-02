"use client";

import { useEffect } from "react";
import { nanoid } from "nanoid";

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
        anonId: getAnonId(),
      }),
    });
  }, [path, productId]);

  return null;
}
