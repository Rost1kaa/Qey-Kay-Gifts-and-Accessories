"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { GalleryMedia } from "@/components/product/gallery-media";
import { ProductGalleryThumbs } from "@/components/product/ProductGalleryThumbs";
import { ZoomImage } from "@/components/product/ZoomImage";
import { Button } from "@/components/ui/button";
import { useSwipe } from "@/lib/hooks/useSwipe";
import { cn } from "@/lib/utils";

import type { ProductGalleryMediaItem, ProductGalleryTab } from "@/components/product/gallery-types";

interface ProductGalleryModalProps {
  open: boolean;
  productTitle: string;
  media: ProductGalleryMediaItem[];
  activeIndex: number;
  onSelect: (index: number) => void;
  onNext: () => void;
  onPrev: () => void;
  onClose: () => void;
  onImageError?: (index: number) => void;
}

function getDefaultTab(media: ProductGalleryMediaItem[]): ProductGalleryTab {
  return media.some((item) => item.type === "image") ? "images" : "videos";
}

export function ProductGalleryModal({
  open,
  productTitle,
  media,
  activeIndex,
  onSelect,
  onNext,
  onPrev,
  onClose,
  onImageError,
}: ProductGalleryModalProps) {
  const [tab, setTab] = useState<ProductGalleryTab>(getDefaultTab(media));

  const swipeHandlers = useSwipe({
    enabled: open && media.length > 1,
    onSwipeLeft: onNext,
    onSwipeRight: onPrev,
  });

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
        return;
      }

      if (event.key === "ArrowRight") {
        onNext();
      }

      if (event.key === "ArrowLeft") {
        onPrev();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, onNext, onPrev, open]);

  const hasImages = media.some((item) => item.type === "image");
  const hasVideos = media.some((item) => item.type === "video");
  const effectiveTab: ProductGalleryTab =
    tab === "images" ? (hasImages ? "images" : hasVideos ? "videos" : "images") : hasVideos ? "videos" : "images";

  const filteredIndices = useMemo(() => {
    return media
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => (effectiveTab === "images" ? item.type === "image" : item.type === "video"));
  }, [effectiveTab, media]);

  const activeItem = media[activeIndex];

  useEffect(() => {
    if (!open || !activeItem) {
      return;
    }

    if (effectiveTab === "images" && activeItem.type !== "image") {
      const firstImage = media.findIndex((item) => item.type === "image");
      if (firstImage >= 0) {
        onSelect(firstImage);
      }
    }

    if (effectiveTab === "videos" && activeItem.type !== "video") {
      const firstVideo = media.findIndex((item) => item.type === "video");
      if (firstVideo >= 0) {
        onSelect(firstVideo);
      }
    }
  }, [activeItem, effectiveTab, media, onSelect, open]);

  if (!open || !activeItem) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-white/80 px-4 py-6 backdrop-blur-sm"
      onClick={onClose}
      aria-hidden={!open}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${productTitle} - სრული გალერეა`}
        className="relative flex h-full w-full max-w-7xl flex-col overflow-hidden border border-neutral-200 bg-white lg:grid lg:grid-cols-[1.4fr_0.8fr]"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="absolute right-3 top-3 z-20 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-neutral-200 bg-white text-black transition-colors duration-200 hover:bg-black hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/25"
          onClick={onClose}
          aria-label="დახურვა"
        >
          <X size={18} />
        </button>

        <div className="relative min-h-[55vh] border-b border-neutral-200 bg-neutral-100 lg:min-h-0 lg:border-b-0 lg:border-r">
          <div className="relative h-full w-full touch-pan-y" {...swipeHandlers}>
            {activeItem.type === "image" ? (
              <ZoomImage
                src={activeItem.url}
                alt={productTitle}
                mode="panel"
                sizes="100vw"
                optimizeWidth={1800}
                optimizeHeight={2000}
                onError={() => onImageError?.(activeIndex)}
              />
            ) : (
              <GalleryMedia
                item={activeItem}
                alt={productTitle}
                mode="modal"
                autoplayWhenInView
              />
            )}
          </div>

          {media.length > 1 ? (
            <>
              <Button
                type="button"
                variant="outline-light"
                size="icon"
                className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/95"
                onClick={onPrev}
                aria-label="წინა მედია"
              >
                <ChevronLeft size={16} />
              </Button>
              <Button
                type="button"
                variant="outline-light"
                size="icon"
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/95"
                onClick={onNext}
                aria-label="შემდეგი მედია"
              >
                <ChevronRight size={16} />
              </Button>
            </>
          ) : null}
        </div>

        <aside className="flex h-full min-h-[260px] flex-col gap-4 p-5">
          <h3 className="font-editorial text-2xl text-black">{productTitle}</h3>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTab("images")}
                className={cn(
                  "inline-flex h-10 cursor-pointer items-center justify-center rounded-full border px-4 text-sm transition-colors duration-200",
                  effectiveTab === "images"
                    ? "border-black bg-black text-white"
                    : "border-neutral-300 bg-white text-black hover:border-black",
                )}
              >
                სურათები
              </button>
              <button
                type="button"
                onClick={() => setTab("videos")}
                className={cn(
                  "inline-flex h-10 cursor-pointer items-center justify-center rounded-full border px-4 text-sm transition-colors duration-200",
                  effectiveTab === "videos"
                    ? "border-black bg-black text-white"
                    : "border-neutral-300 bg-white text-black hover:border-black",
                )}
              >
                ვიდეოები
              </button>
            </div>

            <span className="text-sm text-neutral-600">
              {activeIndex + 1} / {media.length}
            </span>
          </div>

          {filteredIndices.length === 0 ? (
            <div className="rounded-xl border border-dashed border-neutral-300 px-4 py-8 text-center text-sm text-neutral-600">
              {effectiveTab === "images" ? "სურათები არ არის დამატებული." : "ვიდეოები არ არის დამატებული."}
            </div>
          ) : (
            <ProductGalleryThumbs
              media={filteredIndices.map(({ item }) => item)}
              activeIndex={Math.max(
                0,
                filteredIndices.findIndex(({ index }) => index === activeIndex),
              )}
              onSelect={(index) => {
                const item = filteredIndices[index];
                if (item) {
                  onSelect(item.index);
                }
              }}
            />
          )}
        </aside>
      </div>
    </div>
  );
}
