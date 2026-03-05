"use client";

import { useState } from "react";

import { ProductImage } from "@/components/ProductImage";
import { useCart } from "@/components/providers/cart-provider";
import { ProductBadges } from "@/components/products/product-badges";
import { ProductCardActions } from "@/components/products/product-card-actions";
import { WishlistButton } from "@/components/products/wishlist-button";
import { AppLink } from "@/components/ui/AppLink";
import type { ProductWithPrimaryImage } from "@/lib/data/products";
import { getDiscountedPrice } from "@/lib/product-pricing";
import { formatGel } from "@/lib/utils";

interface ProductCardProps {
  product: ProductWithPrimaryImage;
}

export function ProductCard({ product }: ProductCardProps) {
  const image = product.primary_image_url ?? "/images/products/mosaic-light.svg";
  const { addItem } = useCart();
  const [isAdded, setIsAdded] = useState(false);

  const discountedPrice = getDiscountedPrice(Number(product.price_gel), product.sale_percent, product.is_sale);

  function handleAddToCart() {
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name_ka,
        priceGel: discountedPrice ?? Number(product.price_gel),
        imageUrl: image,
      },
      1,
    );

    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1000);
  }

  return (
    <article className="flex h-full flex-col border border-neutral-200 bg-white transition-all duration-200 hover:border-neutral-300 hover:bg-neutral-50 hover:shadow-sm">
      <div className="group relative aspect-[4/5] overflow-hidden border-b border-neutral-200">
        <AppLink
          href={`/products/${product.slug}`}
          className="block h-full w-full cursor-pointer no-underline"
          aria-label={product.name_ka}
        >
          <ProductImage
            src={image}
            alt={product.name_ka}
            fill
            sizes="(min-width: 1280px) 23vw, (min-width: 640px) 45vw, 100vw"
            optimizeWidth={800}
            optimizeHeight={1000}
            className="transition duration-500 group-hover:scale-[1.03]"
          />
        </AppLink>

        <ProductBadges
          isNew={product.is_new}
          isSale={product.is_sale}
          salePercent={product.sale_percent}
          className="absolute left-3 top-3"
        />

        <WishlistButton productId={product.id} compact className="absolute right-3 top-3 z-20" />

        <ProductCardActions
          productHref={`/products/${product.slug}`}
          onAddToCart={handleAddToCart}
          addToCartLabel={isAdded ? "დამატებულია" : "კალათაში"}
        />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-[11px] uppercase text-neutral-600">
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

        {discountedPrice ? (
          <div className="mt-auto space-y-0.5">
            <p className="text-sm font-semibold text-black">{formatGel(discountedPrice)}</p>
            <p className="text-xs text-neutral-500 line-through">{formatGel(Number(product.price_gel))}</p>
          </div>
        ) : (
          <p className="mt-auto text-sm font-semibold text-black">{formatGel(Number(product.price_gel))}</p>
        )}
      </div>
    </article>
  );
}
