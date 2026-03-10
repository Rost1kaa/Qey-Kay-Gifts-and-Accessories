"use client";

import { PlayCircle } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";

import type { ProductGalleryMediaItem } from "@/components/product/gallery-types";
import { SmartImage } from "@/components/ui/smart-image";
import { getYoutubeEmbedUrl, isDirectVideoUrl, isYoutubeUrl } from "@/lib/media";
import { isHttpUrl, resolveMediaUrl } from "@/lib/media-url";
import { cn } from "@/lib/utils";

interface GalleryMediaProps {
  item: ProductGalleryMediaItem;
  alt: string;
  mode: "card" | "modal";
  priority?: boolean;
  onImageError?: () => void;
  autoplayWhenInView?: boolean;
}

function shouldDisableAutoplay() {
  if (typeof window === "undefined") {
    return true;
  }

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
  return prefersReducedMotion || saveData;
}

function isTouchEnvironment() {
  if (typeof window === "undefined") {
    return false;
  }
  return window.matchMedia("(pointer: coarse)").matches;
}

function VideoPlayer({
  src,
  className,
  autoplayWhenInView = false,
}: {
  src: string;
  className: string;
  autoplayWhenInView?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canAutoplay = useMemo(() => autoplayWhenInView && isTouchEnvironment() && !shouldDisableAutoplay(), [autoplayWhenInView]);

  useEffect(() => {
    const videoElement = videoRef.current;
    if (!videoElement || !canAutoplay) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) {
          return;
        }

        if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
          videoElement.play().catch(() => undefined);
        } else {
          videoElement.pause();
        }
      },
      { threshold: [0.6] },
    );

    observer.observe(videoElement);

    return () => {
      observer.disconnect();
      videoElement.pause();
    };
  }, [canAutoplay]);

  return (
    <video ref={videoRef} controls muted playsInline preload="metadata" className={className}>
      <source src={src} />
      თქვენი ბრაუზერი ვიდეოს ვერ აჩვენებს.
    </video>
  );
}

export function GalleryMedia({
  item,
  alt,
  mode,
  priority = false,
  onImageError,
  autoplayWhenInView = false,
}: GalleryMediaProps) {
  const className = mode === "modal" ? "h-full w-full object-contain" : "h-full w-full object-cover";

  if (item.type === "video") {
    const resolvedVideoUrl = resolveMediaUrl(item.url);
    const directVideoUrl =
      resolvedVideoUrl ??
      (isHttpUrl(item.url) || item.url.startsWith("/") ? item.url : null);
    const youtubeEmbedUrl = isYoutubeUrl(item.url) ? getYoutubeEmbedUrl(item.url) : null;

    if (youtubeEmbedUrl) {
      return (
        <iframe
          src={youtubeEmbedUrl}
          title="პროდუქტის ვიდეო"
          className={className}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
        />
      );
    }

    if (directVideoUrl && isDirectVideoUrl(directVideoUrl)) {
      return <VideoPlayer src={directVideoUrl} className={className} autoplayWhenInView={autoplayWhenInView} />;
    }

    return (
      <div className={cn("flex items-center justify-center bg-neutral-900 text-white", className)}>
        <div className="flex items-center gap-2 text-sm">
          <PlayCircle size={18} />
          <span>ვიდეო</span>
        </div>
      </div>
    );
  }

  return (
    <SmartImage
      src={item.url}
      alt={alt}
      fill
      sizes={mode === "modal" ? "100vw" : "(min-width: 1280px) 56vw, 100vw"}
      priority={priority}
      optimizeWidth={mode === "modal" ? 1800 : 1200}
      optimizeHeight={mode === "modal" ? 1800 : 1400}
      className={className}
      onError={() => onImageError?.()}
    />
  );
}
