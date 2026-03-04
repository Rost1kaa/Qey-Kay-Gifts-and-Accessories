"use client";

import { Button } from "@/components/ui/button";
import { AppLink } from "@/components/ui/AppLink";
import { SmartImage } from "@/components/ui/smart-image";
import { useCart } from "@/components/providers/cart-provider";
import { formatGel } from "@/lib/utils";

export function CartTable() {
  const { items, removeItem, updateQty, totalGel } = useCart();

  if (items.length === 0) {
    return (
      <div className="border border-dashed border-neutral-300 bg-white p-12 text-center">
        <p className="text-black">კალათა ცარიელია.</p>
        <AppLink href="/products" variant="outline" tone="light" className="mt-5 uppercase tracking-[0.12em]">
          პროდუქტების დათვალიერება
        </AppLink>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        {items.map((item) => (
          <div
            key={item.productId}
            className="grid items-center gap-4 border border-neutral-200 bg-white p-4 sm:grid-cols-[96px_1fr_auto_auto_auto]"
          >
            <SmartImage
              src={item.imageUrl}
              alt={item.name}
              width={96}
              height={96}
              optimizeWidth={240}
              optimizeHeight={240}
              className="h-20 w-20 object-cover"
            />

            <div>
              <AppLink href={`/products/${item.slug}`} className="font-medium no-underline hover:opacity-70">
                {item.name}
              </AppLink>
              <p className="mt-1 text-sm text-neutral-600">{formatGel(item.priceGel)}</p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline-light"
                size="icon"
                className="h-8 w-8 border-neutral-300 text-base"
                onClick={() => updateQty(item.productId, item.qty - 1)}
              >
                -
              </Button>
              <span className="w-8 text-center text-sm text-black">{item.qty}</span>
              <Button
                type="button"
                variant="outline-light"
                size="icon"
                className="h-8 w-8 border-neutral-300 text-base"
                onClick={() => updateQty(item.productId, item.qty + 1)}
              >
                +
              </Button>
            </div>

            <p className="text-sm font-semibold text-black">{formatGel(item.qty * item.priceGel)}</p>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-auto border-transparent px-2 py-1 text-xs uppercase tracking-[0.12em] text-neutral-600 hover:bg-neutral-100 hover:text-black"
              onClick={() => removeItem(item.productId)}
            >
              წაშლა
            </Button>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border border-neutral-200 bg-white p-5">
        <p className="font-editorial text-3xl text-black">{formatGel(totalGel)}</p>
        <AppLink href="/checkout" variant="pill" tone="light" className="uppercase tracking-[0.12em]">
          გადახდაზე გადასვლა
        </AppLink>
      </div>
    </div>
  );
}
