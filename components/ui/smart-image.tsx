"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

import { getCloudinaryOptimizedUrl } from "@/lib/cloudinary-image";
import { cn } from "@/lib/utils";

interface SmartImageProps extends Omit<ImageProps, "src"> {
  src: string;
  fallbackSrc?: string;
  wrapperClassName?: string;
  optimizeWidth?: number;
  optimizeHeight?: number;
  optimizeCrop?: "fill" | "limit";
}

export function SmartImage({
  src,
  fallbackSrc = "/images/products/mosaic-light.svg",
  className,
  wrapperClassName,
  optimizeWidth,
  optimizeHeight,
  optimizeCrop,
  alt,
  ...props
}: SmartImageProps) {
  const [hasError, setHasError] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const resolvedSrc = hasError ? fallbackSrc : src || fallbackSrc;
  const optimizedSrc = getCloudinaryOptimizedUrl(resolvedSrc, {
    width: optimizeWidth,
    height: optimizeHeight,
    crop: optimizeCrop,
  });

  return (
    <div className={cn("relative overflow-hidden", wrapperClassName)}>
      <div
        className={cn(
          "absolute inset-0 bg-neutral-100 transition-opacity duration-300",
          loaded ? "opacity-0" : "animate-pulse opacity-100",
        )}
      />
      <Image
        {...props}
        alt={alt}
        src={optimizedSrc}
        className={cn(className, !loaded && "opacity-0", loaded && "opacity-100", "transition-opacity duration-300")}
        onLoad={(event) => {
          props.onLoad?.(event);
          setLoaded(true);
        }}
        onError={(event) => {
          props.onError?.(event);
          setHasError(true);
          setLoaded(true);
        }}
      />
    </div>
  );
}
