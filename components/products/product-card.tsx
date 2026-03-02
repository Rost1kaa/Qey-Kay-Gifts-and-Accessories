"use client";

import Image from "next/image";
import { useState } from "react";

import { useCart } from "@/components/providers/cart-provider";
import { AppLink } from "@/components/ui/AppLink";
import { ImageCartOverlay } from "@/components/ui/image-cart-overlay";
import type { ProductWithImages } from "@/lib/types";
import { formatGel } from "@/lib/utils";

interface ProductCardProps {
  product: ProductWithImages;
}

export function ProductCard({ product }: ProductCardProps) {
  const image = product.images[0]?.url ?? "/images/products/mosaic-light.svg";
  const { addItem } = useCart();
  const [isAdded, setIsAdded] = useState(false);

  function handleAddToCart() {
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name_ka,
        priceGel: Number(product.price_gel),
        imageUrl: image,
      },
      1,
    );

    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1000);
  }

  return (
    <article className="group flex h-full flex-col border border-neutral-200 bg-white transition-all duration-200 hover:border-neutral-300 hover:bg-neutral-50 hover:shadow-sm">
      <div className="relative aspect-[4/5] overflow-hidden border-b border-neutral-200">
        <AppLink
          href={`/products/${product.slug}`}
          className="block h-full w-full cursor-pointer no-underline"
          aria-label={product.name_ka}
        >
          <Image
            src={image}
            alt={product.name_ka}
            fill
            sizes="(min-width: 1280px) 23vw, (min-width: 640px) 45vw, 100vw"
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        </AppLink>

        {product.featured ? (
          <span className="absolute left-3 top-3 bg-black px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
            ფასდაკლება
          </span>
        ) : null}

        <ImageCartOverlay
          onAddToCart={handleAddToCart}
          ariaLabel={isAdded ? "დამატებულია" : "კალათაში დამატება"}
          tone="light"
        />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-[11px] uppercase tracking-[0.14em] text-[#555555]">
          {product.subcategory?.name_ka || product.category?.name_ka}
        </p>

        <h3 className="min-h-[3.5rem] text-lg leading-7 text-black">
          <AppLink
            href={`/products/${product.slug}`}
            className="cursor-pointer no-underline transition-opacity duration-200 hover:opacity-70"
          >
            {product.name_ka}
          </AppLink>
        </h3>

        <p className="mt-auto text-sm font-semibold text-black">{formatGel(Number(product.price_gel))}</p>
      </div>
    </article>
  );
}

