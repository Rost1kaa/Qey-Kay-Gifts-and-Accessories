"use client";

import { nanoid } from "nanoid";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { AppLink } from "@/components/ui/AppLink";
import { useCart } from "@/components/providers/cart-provider";
import { formatGel } from "@/lib/utils";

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

export function CheckoutPanel() {
  const { items, totalGel } = useCart();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function startCheckout() {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/checkout/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: items.map((item) => ({ productId: item.productId, qty: item.qty })),
          anonId: getAnonId(),
        }),
      });

      if (!response.ok) {
        const json = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(json.error || "გადახდის სესიის შექმნა ვერ მოხერხდა");
      }

      const json = (await response.json()) as { redirectUrl: string };
      window.location.assign(json.redirectUrl);
    } catch (checkoutError) {
      setError(checkoutError instanceof Error ? checkoutError.message : "გადახდის სესიის შექმნა ვერ მოხერხდა");
    } finally {
      setIsLoading(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="border border-dashed border-[#d7d7d7] bg-white p-12 text-center">
        <p className="text-[#111111]">გადახდაზე გადასასვლელად ჯერ კალათა შეავსე.</p>
        <AppLink
          href="/products"
         
          variant="outline" tone="light"
          
          className="mt-4 uppercase tracking-[0.12em]"
        >
          პროდუქტების ნახვა
        </AppLink>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="border border-[#ececec] bg-white p-6">
        <h2 className="font-editorial text-3xl text-[#111111]">შეკვეთის შეჯამება</h2>
        <div className="mt-5 space-y-3 text-sm text-[#555555]">
          {items.map((item) => (
            <div key={item.productId} className="flex items-center justify-between border-b border-[#f2f2f2] pb-2">
              <span>
                {item.name} x {item.qty}
              </span>
              <span className="font-medium text-[#111111]">{formatGel(item.priceGel * item.qty)}</span>
            </div>
          ))}
        </div>
        <div className="mt-6 border-t border-[#e7e7e7] pt-4 text-2xl font-semibold text-[#111111]">
          ჯამი: {formatGel(totalGel)}
        </div>
      </div>

      <div className="border border-[#ececec] bg-[#f9f9f9] p-6">
        <p className="text-sm leading-7 text-[#555555]">
          შეკვეთა საბოლოოდ გადახდილად მონიშნული იქნება მხოლოდ UniPAY ვებჰუკის ვერიფიკაციის შემდეგ.
        </p>

        {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}

        <Button
          type="button"
          variant="primary"
          fullWidth
          disabled={isLoading}
          onClick={startCheckout}
          className="mt-6 uppercase tracking-[0.14em]"
        >
          {isLoading ? "იქმნება..." : "UniPAY გადახდა"}
        </Button>
      </div>
    </div>
  );
}

