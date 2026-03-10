"use client";

import { SmartImage } from "@/components/ui/smart-image";
import { CDN_MEDIA_DEFAULTS, LEGACY_MEDIA_FALLBACKS } from "@/lib/media-url";
import { cn } from "@/lib/utils";

interface ProductImageProps {
  src: string | null;
  alt: string;
  fill?: boolean;
  width?: number;
  height?: number;
  sizes?: string;
  priority?: boolean;
  className?: string;
  wrapperClassName?: string;
  optimizeWidth?: number;
  optimizeHeight?: number;
}

export function ProductImage({
  src,
  alt,
  fill = false,
  width,
  height,
  sizes,
  priority = false,
  className,
  wrapperClassName,
  optimizeWidth,
  optimizeHeight,
}: ProductImageProps) {
  const source = src ?? CDN_MEDIA_DEFAULTS.productImage;

  if (fill) {
    return (
      <SmartImage
        src={source}
        fallbackSrc={LEGACY_MEDIA_FALLBACKS.productImage}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        optimizeWidth={optimizeWidth}
        optimizeHeight={optimizeHeight}
        wrapperClassName={cn("h-full w-full bg-neutral-100", wrapperClassName)}
        className={cn("object-cover", className)}
      />
    );
  }

  return (
    <SmartImage
      src={source}
      fallbackSrc={LEGACY_MEDIA_FALLBACKS.productImage}
      alt={alt}
      width={width ?? 1200}
      height={height ?? 1200}
      sizes={sizes}
      priority={priority}
      optimizeWidth={optimizeWidth}
      optimizeHeight={optimizeHeight}
      wrapperClassName={cn("bg-neutral-100", wrapperClassName)}
      className={cn("object-cover", className)}
    />
  );
}
