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
  fill,
  ...props
}: SmartImageProps) {
  const source = src || fallbackSrc;
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const [loadedSource, setLoadedSource] = useState<string | null>(null);

  const resolvedSrc = failedSource === source ? fallbackSrc : source;
  const optimizedSrc = getCloudinaryOptimizedUrl(resolvedSrc, {
    width: optimizeWidth,
    height: optimizeHeight,
    crop: optimizeCrop,
  });

  const isLoaded = loadedSource === optimizedSrc;

  return (
    <div className={cn("relative overflow-hidden", fill && "h-full w-full", wrapperClassName)}>
      <div
        className={cn(
          "absolute inset-0 bg-neutral-100 transition-opacity duration-300",
          isLoaded ? "opacity-0" : "animate-pulse opacity-100",
        )}
      />
      <Image
        key={optimizedSrc}
        fill={fill}
        {...props}
        alt={alt}
        src={optimizedSrc}
        className={cn(
          className,
          !isLoaded && "opacity-0",
          isLoaded && "opacity-100",
          "transition-opacity duration-300",
        )}
        onLoad={(event) => {
          props.onLoad?.(event);
          setLoadedSource(optimizedSrc);
        }}
        onError={(event) => {
          props.onError?.(event);

          if (resolvedSrc !== fallbackSrc) {
            setFailedSource(source);
            setLoadedSource(null);
            return;
          }

          setLoadedSource(optimizedSrc);
        }}
      />
    </div>
  );
}
