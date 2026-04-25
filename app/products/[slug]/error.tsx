"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { AppLink } from "@/components/ui/AppLink";

interface ProductPageErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ProductPageError({ error, reset }: ProductPageErrorProps) {
  useEffect(() => {
    console.error("[product-page:error-boundary]", {
      message: error.message,
      digest: error.digest,
    });
  }, [error]);

  return (
    <div className="space-y-5 border border-neutral-200 bg-white p-8 text-center">
      <h2 className="font-editorial text-4xl text-black">შეცდომა</h2>
      <p className="mx-auto max-w-lg text-sm text-neutral-600">
        დაფიქსირდა ტექნიკური ხარვეზი. სცადეთ თავიდან.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button type="button" variant="primary" onClick={reset}>
          ხელახლა ცდა
        </Button>
        <AppLink href="/products" variant="outline" tone="light">
          ყველა პროდუქტის ნახვა
        </AppLink>
      </div>
    </div>
  );
}
