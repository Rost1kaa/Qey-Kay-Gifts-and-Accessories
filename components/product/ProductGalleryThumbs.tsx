"use client";

import { Play } from "lucide-react";
import { useMemo, useRef } from "react";

import type { ProductGalleryMediaItem } from "@/components/product/gallery-types";
import { SmartImage } from "@/components/ui/smart-image";
import { getYoutubeEmbedUrl, isDirectVideoUrl, isYoutubeUrl } from "@/lib/media";
import { isHttpUrl, resolveMediaUrl } from "@/lib/media-url";
import { cn } from "@/lib/utils";

interface ProductGalleryThumbsProps {
  media: ProductGalleryMediaItem[];
  activeIndex: number;
  onSelect: (index: number) => void;
  className?: string;
}

function shouldDisablePreview() {
  if (typeof window === "undefined") {
    return true;
  }

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const saveData = Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  return prefersReducedMotion || saveData || !canHover;
}

function getYoutubeVideoId(url: string) {
  const embedUrl = getYoutubeEmbedUrl(url);
  if (!embedUrl) {
    return null;
  }

  try {
    const parsed = new URL(embedUrl);
    return parsed.pathname.replace("/embed/", "").trim() || null;
  } catch {
    return null;
  }
}

function getYoutubeThumb(url: string) {
  const id = getYoutubeVideoId(url);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : null;
}

function VideoThumb({
  url,
  title,
  shouldPreview,
}: {
  url: string;
  title: string;
  shouldPreview: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const youtubeThumb = isYoutubeUrl(url) ? getYoutubeThumb(url) : null;
  const resolvedVideoUrl = resolveMediaUrl(url) ?? (isHttpUrl(url) || url.startsWith("/") ? url : null);
  const directVideo = Boolean(resolvedVideoUrl && isDirectVideoUrl(resolvedVideoUrl));

  if (youtubeThumb) {
    return (
      <>
        <SmartImage
          src={youtubeThumb}
          alt={title}
          fill
          sizes="64px"
          optimizeWidth={240}
          optimizeHeight={300}
          className="object-cover opacity-85"
        />
        <div className="absolute inset-0 flex items-center justify-center text-white">
          <Play size={18} />
        </div>
      </>
    );
  }

  if (!directVideo) {
    return (
      <div className="absolute inset-0 flex items-center justify-center bg-neutral-900 text-white">
        <Play size={18} />
      </div>
    );
  }

  return (
    <>
      <video
        ref={videoRef}
        muted
        playsInline
        preload="metadata"
        className="h-full w-full object-cover"
        onMouseEnter={() => {
          if (!shouldPreview) {
            return;
          }
          videoRef.current?.play().catch(() => undefined);
        }}
        onMouseLeave={() => {
          if (!videoRef.current) {
            return;
          }
          videoRef.current.pause();
          videoRef.current.currentTime = 0;
        }}
      >
        <source src={resolvedVideoUrl ?? undefined} />
      </video>
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-white">
        <Play size={18} />
      </div>
    </>
  );
}

export function ProductGalleryThumbs({
  media,
  activeIndex,
  onSelect,
  className,
}: ProductGalleryThumbsProps) {
  const shouldPreview = useMemo(() => !shouldDisablePreview(), []);

  if (media.length === 0) {
    return null;
  }

  return (
    <div className={cn("overflow-x-auto pb-1", className)}>
      <div className="flex min-w-max items-center gap-2.5">
        {media.map((item, index) => {
          const active = index === activeIndex;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(index)}
              className={cn(
                "relative h-20 w-16 shrink-0 cursor-pointer overflow-hidden border bg-white transition-all duration-200",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/25 focus-visible:ring-offset-2",
                active ? "border-black shadow-sm" : "border-neutral-200 hover:border-neutral-400",
              )}
              aria-label={item.type === "video" ? "ვიდეოს ნახვა" : "სურათის ნახვა"}
            >
              {item.type === "image" ? (
                <SmartImage
                  src={item.url}
                  alt="პროდუქტის მინიატურა"
                  fill
                  sizes="64px"
                  optimizeWidth={240}
                  optimizeHeight={300}
                  className="object-cover"
                />
              ) : (
                <VideoThumb url={item.url} title="ვიდეოს მინიატურა" shouldPreview={shouldPreview} />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
