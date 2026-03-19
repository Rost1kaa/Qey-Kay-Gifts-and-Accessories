"use client";

import { useMemo, useRef, useState } from "react";

import { ProductImage } from "@/components/ProductImage";
import { useCart } from "@/components/providers/cart-provider";
import { ProductBadges } from "@/components/products/product-badges";
import { ProductCardActions } from "@/components/products/product-card-actions";
import { WishlistButton } from "@/components/products/wishlist-button";
import { AppLink } from "@/components/ui/AppLink";
import { animateImageToCart } from "@/lib/animations/fly-to-cart";
import type { ProductWithPrimaryImage } from "@/lib/data/products";
import { CDN_MEDIA_DEFAULTS, isHttpUrl, resolveMediaUrl } from "@/lib/media-url";
import { preloadImage } from "@/lib/preloadMedia";
import { getDiscountedPrice } from "@/lib/product-pricing";
import { isSoldOut } from "@/lib/stock";
import { cn, formatGel } from "@/lib/utils";

interface ProductCardProps {
  product: ProductWithPrimaryImage;
}

function getSecondImageUrl(product: ProductWithPrimaryImage, primary: string) {
  const candidates = (product.images ?? [])
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((image) => resolveMediaUrl(image.url) ?? image.url)
    .filter(Boolean);

  return candidates.find((url) => url !== primary) ?? null;
}

function getPrimaryVideoUrl(product: ProductWithPrimaryImage) {
  return (product.media ?? [])
    .filter((item) => item.type === "video" && item.url?.trim())
    .sort((a, b) => a.position - b.position)[0]?.url ?? null;
}

function canUseDesktopHover() {
  if (typeof window === "undefined") {
    return false;
  }
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

export function ProductCard({ product }: ProductCardProps) {
  const image = resolveMediaUrl(product.primary_image_url) ?? CDN_MEDIA_DEFAULTS.productImage;
  const secondImage = useMemo(() => getSecondImageUrl(product, image), [image, product]);
  const primaryVideoUrl = useMemo(() => getPrimaryVideoUrl(product), [product]);
  const resolvedPrimaryVideoUrl = useMemo(
    () => {
      if (!primaryVideoUrl) {
        return null;
      }

      const resolved = resolveMediaUrl(primaryVideoUrl);
      if (resolved) {
        return resolved;
      }

      return isHttpUrl(primaryVideoUrl) || primaryVideoUrl.startsWith("/") ? primaryVideoUrl : null;
    },
    [primaryVideoUrl],
  );
  const { addItem } = useCart();
  const [isAdded, setIsAdded] = useState(false);
  const [failedVideoUrl, setFailedVideoUrl] = useState<string | null>(null);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const [glow, setGlow] = useState({ x: 50, y: 50, opacity: 0 });
  const imageAreaRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const showVideoPreview = Boolean(resolvedPrimaryVideoUrl) && failedVideoUrl !== resolvedPrimaryVideoUrl;
  const soldOut = isSoldOut(product.stock);

  const discountedPrice = getDiscountedPrice(Number(product.price_gel), product.sale_percent, product.is_sale);

  function handleAddToCart() {
    if (soldOut) {
      return;
    }

    animateImageToCart(image, imageAreaRef.current);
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
    <article
      className={cn(
        "flex h-full flex-col border border-neutral-200 bg-white transition-[transform,box-shadow,border-color,background-color,opacity] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-neutral-300 hover:bg-neutral-50 hover:shadow-sm",
        soldOut && "opacity-90",
      )}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg) translateZ(0)`,
        willChange: "transform",
      }}
    >
      <div
        ref={imageAreaRef}
        className="group relative aspect-[4/5] overflow-hidden border-b border-neutral-200"
        onMouseMove={(event) => {
          if (!canUseDesktopHover()) {
            return;
          }

          const rect = event.currentTarget.getBoundingClientRect();
          const x = (event.clientX - rect.left) / rect.width;
          const y = (event.clientY - rect.top) / rect.height;

          const rotateY = (x - 0.5) * 10;
          const rotateX = (0.5 - y) * 10;
          setTilt({
            rotateX: Math.max(-5, Math.min(5, rotateX)),
            rotateY: Math.max(-5, Math.min(5, rotateY)),
          });

          setGlow({
            x: x * 100,
            y: y * 100,
            opacity: 1,
          });
        }}
        onMouseLeave={() => {
          setTilt({ rotateX: 0, rotateY: 0 });
          setGlow((previous) => ({ ...previous, opacity: 0 }));

          if (showVideoPreview && videoRef.current) {
            videoRef.current.play().catch(() => undefined);
          }
        }}
        onMouseEnter={() => {
          preloadImage(image);
          if (secondImage) {
            preloadImage(secondImage);
          }

          if (showVideoPreview && videoRef.current) {
            videoRef.current.pause();
          }
        }}
      >
        <AppLink href={`/products/${product.slug}`} className="block h-full w-full cursor-pointer no-underline" aria-label={product.name_ka}>
          <div className="relative h-full w-full">
            {showVideoPreview ? (
              <video
                ref={videoRef}
                src={resolvedPrimaryVideoUrl ?? undefined}
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                className="h-full w-full object-cover transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                onError={() => setFailedVideoUrl(resolvedPrimaryVideoUrl)}
              />
            ) : (
              <>
                <ProductImage
                  src={image}
                  alt={product.name_ka}
                  fill
                  sizes="(min-width: 1280px) 23vw, (min-width: 640px) 45vw, 100vw"
                  optimizeWidth={800}
                  optimizeHeight={1000}
                  className="transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
                />
                {secondImage ? (
                  <ProductImage
                    src={secondImage}
                    alt={`${product.name_ka} დამატებითი ფოტო`}
                    fill
                    sizes="(min-width: 1280px) 23vw, (min-width: 640px) 45vw, 100vw"
                    optimizeWidth={800}
                    optimizeHeight={1000}
                    className="absolute inset-0 opacity-0 transition-opacity duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:opacity-100"
                  />
                ) : null}
              </>
            )}
          </div>
        </AppLink>

        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: glow.opacity * 0.4,
            background: `radial-gradient(circle at ${glow.x}% ${glow.y}%, rgba(255,255,255,0.75) 0%, rgba(255,255,255,0.35) 30%, rgba(255,255,255,0) 70%)`,
          }}
        />

        <ProductBadges
          isNew={product.is_new}
          isSale={product.is_sale}
          salePercent={product.sale_percent}
          soldOut={soldOut}
          className="absolute left-3 top-3"
        />

        <WishlistButton productId={product.id} compact className="absolute right-3 top-3 z-20" />

        <ProductCardActions
          productHref={`/products/${product.slug}`}
          onAddToCart={handleAddToCart}
          addToCartLabel={soldOut ? "არ არის ხელმისაწვდომი" : isAdded ? "დამატებულია" : "კალათაში"}
          disableAddToCart={soldOut}
        />
      </div>

      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-[11px] text-neutral-600">{product.subcategory?.name_ka || product.category?.name_ka}</p>

        <h3 className="min-h-[3.5rem] text-lg leading-7 text-black">
          <AppLink href={`/products/${product.slug}`} className="cursor-pointer no-underline transition-opacity duration-200 hover:opacity-70">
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
