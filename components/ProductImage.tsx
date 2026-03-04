"use client";

import { SmartImage } from "@/components/ui/smart-image";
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
  if (fill) {
    return (
      <SmartImage
        src={src ?? "/images/products/mosaic-light.svg"}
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
      src={src ?? "/images/products/mosaic-light.svg"}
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
