"use client";

import { Heart, Loader2 } from "lucide-react";

import { useWishlist } from "@/components/providers/wishlist-provider";
import { ProductGrid } from "@/components/products/product-grid";
import { AppLink } from "@/components/ui/AppLink";

export default function WishlistPage() {
  const { items, total, isLoading, isAuthenticated } = useWishlist();

  return (
    <div className="space-y-8">
      <div className="border-b border-neutral-200 pb-5">
        <h1 className="font-editorial text-5xl text-black">რჩეულები</h1>
        <p className="mt-2 text-sm text-neutral-600">
          {isAuthenticated
            ? `შენახულია ${total} პროდუქტი.`
            : "სტუმრის რეჟიმი: რჩეულები ინახება ამ მოწყობილობაზე."}
        </p>
      </div>

      {isLoading ? (
        <div className="flex min-h-[220px] items-center justify-center border border-neutral-200 bg-white">
          <Loader2 size={20} className="animate-spin text-black" />
        </div>
      ) : items.length > 0 ? (
        <ProductGrid products={items} />
      ) : (
        <div className="border border-dashed border-neutral-300 bg-white px-6 py-16 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center border border-black text-black">
            <Heart size={18} />
          </span>
          <p className="mt-4 text-sm text-neutral-600">რჩეულების სია ამ ეტაპზე ცარიელია.</p>
          <AppLink href="/products" variant="pill" tone="light" className="mt-6 uppercase tracking-[0.12em]">
            პროდუქტების ნახვა
          </AppLink>
        </div>
      )}
    </div>
  );
}
