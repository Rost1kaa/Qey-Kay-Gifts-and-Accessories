"use client";

import { useEffect } from "react";

import { AppLink } from "@/components/ui/AppLink";
import { Button } from "@/components/ui/button";

export default function CheckoutError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("checkout_route_error", {
      message: error.message,
      digest: error.digest,
    });
  }, [error]);

  return (
    <div className="border border-neutral-200 bg-white p-10">
      <h1 className="font-editorial text-5xl text-black">გადახდის გვერდზე პრობლემა დაფიქსირდა</h1>
      <p className="mt-4 text-sm text-neutral-600">
        გვერდის ჩატვირთვისას მოხდა შეცდომა. სცადეთ თავიდან ან დაბრუნდით კალათაში.
      </p>

      <div className="mt-7 flex flex-wrap gap-3">
        <Button type="button" variant="primary" onClick={reset} className="uppercase tracking-[0.12em]">
          თავიდან ცდა
        </Button>
        <AppLink href="/cart" variant="outline" tone="light" className="uppercase tracking-[0.12em]">
          კალათაში დაბრუნება
        </AppLink>
      </div>
    </div>
  );
}
