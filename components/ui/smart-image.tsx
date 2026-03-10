"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";

import { LEGACY_MEDIA_FALLBACKS, resolveMediaUrl } from "@/lib/media-url";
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
  fallbackSrc = LEGACY_MEDIA_FALLBACKS.productImage,
  className,
  wrapperClassName,
  optimizeWidth,
  optimizeHeight,
  optimizeCrop,
  alt,
  fill,
  ...props
}: SmartImageProps) {
  void optimizeWidth;
  void optimizeHeight;
  void optimizeCrop;

  const fallbackSource = resolveMediaUrl(fallbackSrc) ?? LEGACY_MEDIA_FALLBACKS.productImage;
  const source = resolveMediaUrl(src) ?? fallbackSource;
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const [loadedSource, setLoadedSource] = useState<string | null>(null);

  const resolvedSrc = failedSource === source ? fallbackSource : source;

  const isLoaded = loadedSource === resolvedSrc;

  return (
    <div className={cn("relative overflow-hidden", fill && "h-full w-full", wrapperClassName)}>
      <div
        className={cn(
          "absolute inset-0 bg-neutral-100 transition-opacity duration-300",
          isLoaded ? "opacity-0" : "animate-pulse opacity-100",
        )}
      />
      <Image
        key={resolvedSrc}
        fill={fill}
        {...props}
        alt={alt}
        src={resolvedSrc}
        className={cn(
          className,
          !isLoaded && "opacity-0",
          isLoaded && "opacity-100",
          "transition-opacity duration-300",
        )}
        onLoad={(event) => {
          props.onLoad?.(event);
          setLoadedSource(resolvedSrc);
        }}
        onError={(event) => {
          props.onError?.(event);

          if (resolvedSrc !== fallbackSource) {
            setFailedSource(source);
            setLoadedSource(null);
            return;
          }

          setLoadedSource(resolvedSrc);
        }}
      />
    </div>
  );
}
