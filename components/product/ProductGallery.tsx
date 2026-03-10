"use client";

import { Expand } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { GalleryMedia } from "@/components/product/gallery-media";
import type { ProductGalleryMediaItem } from "@/components/product/gallery-types";
import { ImageZoom } from "@/components/product/ImageZoom";
import { LightboxModal } from "@/components/product/LightboxModal";
import { ProductGalleryThumbs } from "@/components/product/ProductGalleryThumbs";
import { Button } from "@/components/ui/button";
import { useSwipe } from "@/lib/hooks/useSwipe";
import { CDN_MEDIA_DEFAULTS } from "@/lib/media-url";
import { preloadAdjacentMedia } from "@/lib/preloadMedia";
import { cn } from "@/lib/utils";

interface ProductGalleryProps {
  productTitle: string;
  media: ProductGalleryMediaItem[];
  className?: string;
  fallbackImageUrl?: string;
}

function buildGalleryMedia(media: ProductGalleryMediaItem[], fallbackImageUrl: string): ProductGalleryMediaItem[] {
  const cleaned = media
    .filter((item) => item.url?.trim())
    .slice()
    .sort((a, b) => a.position - b.position);

  if (cleaned.length > 0) {
    return cleaned;
  }

  return [
    {
      id: "gallery-fallback",
      url: fallbackImageUrl,
      type: "image",
      position: 1,
    },
  ];
}

export function ProductGallery({
  productTitle,
  media,
  className,
  fallbackImageUrl = CDN_MEDIA_DEFAULTS.productImage,
}: ProductGalleryProps) {
  const galleryMedia = useMemo(() => buildGalleryMedia(media, fallbackImageUrl), [fallbackImageUrl, media]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const failedIdsRef = useRef<Set<string>>(new Set());
  const mediaKey = useMemo(() => galleryMedia.map((item) => item.id).join("|"), [galleryMedia]);

  useEffect(() => {
    failedIdsRef.current.clear();
  }, [mediaKey]);

  const safeActiveIndex = galleryMedia[activeIndex] ? activeIndex : 0;
  const activeItem = galleryMedia[safeActiveIndex];

  function selectIndex(index: number) {
    if (index < 0 || index >= galleryMedia.length) {
      return;
    }
    setActiveIndex(index);
  }

  function goNext() {
    if (galleryMedia.length <= 1) {
      return;
    }
    setActiveIndex((current) => (current + 1) % galleryMedia.length);
  }

  function goPrev() {
    if (galleryMedia.length <= 1) {
      return;
    }
    setActiveIndex((current) => (current - 1 + galleryMedia.length) % galleryMedia.length);
  }

  const swipeHandlers = useSwipe({
    enabled: galleryMedia.length > 1,
    onSwipeLeft: goNext,
    onSwipeRight: goPrev,
  });

  useEffect(() => {
    preloadAdjacentMedia(galleryMedia, safeActiveIndex);
  }, [galleryMedia, safeActiveIndex]);

  function handleImageError(index: number) {
    const item = galleryMedia[index];
    if (!item || item.type !== "image") {
      return;
    }

    failedIdsRef.current.add(item.id);

    if (galleryMedia.length > 1) {
      for (let offset = 1; offset < galleryMedia.length; offset += 1) {
        const nextIndex = (index + offset) % galleryMedia.length;
        const nextItem = galleryMedia[nextIndex];
        if (!nextItem) {
          continue;
        }

        if (nextItem.type === "video" || !failedIdsRef.current.has(nextItem.id)) {
          setActiveIndex(nextIndex);
          break;
        }
      }
    }
  }

  if (!activeItem) {
    return (
      <div className={cn("relative aspect-[4/5] border border-neutral-200 bg-neutral-100", className)}>
        <div className="flex h-full w-full items-center justify-center text-sm text-neutral-500">მედია ვერ მოიძებნა</div>
      </div>
    );
  }

  return (
    <>
      <div className={cn("space-y-3", className)}>
        <div
          className="group relative aspect-[4/5] w-full overflow-hidden border border-neutral-200 bg-neutral-100 touch-pan-y"
          {...swipeHandlers}
        >
          {activeItem.type === "image" ? (
            <button
              type="button"
              className="block h-full w-full cursor-zoom-in"
              onClick={() => setIsModalOpen(true)}
              aria-label="მედიის სრული ნახვა"
            >
              <ImageZoom
                src={activeItem.url}
                alt={productTitle}
                priority={safeActiveIndex === 0}
                onError={() => handleImageError(safeActiveIndex)}
                disabled={isModalOpen}
              />
            </button>
          ) : (
            <div className="relative h-full w-full">
              <GalleryMedia item={activeItem} alt={productTitle} mode="card" priority autoplayWhenInView />
            </div>
          )}

          <Button
            type="button"
            variant="outline-light"
            size="icon"
            className="absolute right-3 top-3 z-20 bg-white/90"
            onClick={() => setIsModalOpen(true)}
            aria-label="სრული ეკრანი"
          >
            <Expand size={16} />
          </Button>
        </div>

        <ProductGalleryThumbs media={galleryMedia} activeIndex={safeActiveIndex} onSelect={selectIndex} />
      </div>

      <LightboxModal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        productTitle={productTitle}
        media={galleryMedia}
        activeIndex={safeActiveIndex}
        onSelect={selectIndex}
        onNext={goNext}
        onPrev={goPrev}
        onImageError={handleImageError}
      />
    </>
  );
}
