"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect } from "react";

import { GalleryMedia } from "@/components/product/gallery-media";
import type { ProductGalleryMediaItem } from "@/components/product/gallery-types";
import { ModalMagnifier } from "@/components/product/ModalMagnifier";
import { ProductGalleryThumbs } from "@/components/product/ProductGalleryThumbs";
import { Button } from "@/components/ui/button";
import { useSwipe } from "@/lib/hooks/useSwipe";
import { preloadAdjacentMedia } from "@/lib/preloadMedia";

interface LightboxModalProps {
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

export function LightboxModal({
  open,
  productTitle,
  media,
  activeIndex,
  onSelect,
  onNext,
  onPrev,
  onClose,
  onImageError,
}: LightboxModalProps) {
  const activeItem = media[activeIndex];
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

  useEffect(() => {
    if (!open || media.length <= 1) {
      return;
    }

    preloadAdjacentMedia(media, activeIndex);
  }, [activeIndex, media, open]);

  if (!open || !activeItem) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[120] bg-black/70 px-4 py-6 backdrop-blur-sm" onClick={onClose} aria-hidden={!open}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${productTitle} - სრული გალერეა`}
        className="relative mx-auto grid h-full w-full max-w-7xl grid-rows-[minmax(0,1fr)_auto] overflow-hidden border border-neutral-200 bg-white lg:grid-cols-[1.35fr_0.85fr] lg:grid-rows-1"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="absolute right-4 top-4 z-30 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-neutral-200 bg-white text-black transition-all duration-200 hover:bg-neutral-100 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/25"
          onClick={onClose}
          aria-label="დახურვა"
        >
          <X size={18} />
        </button>

        <div className="relative border-b border-neutral-200 bg-neutral-100 lg:border-b-0 lg:border-r">
          <div className="relative h-full min-h-[55vh] w-full touch-pan-y pt-16 lg:pt-0" {...swipeHandlers}>
            {activeItem.type === "image" ? (
              <ModalMagnifier src={activeItem.url} alt={productTitle} onError={() => onImageError?.(activeIndex)} />
            ) : (
              <GalleryMedia
                item={activeItem}
                alt={productTitle}
                mode="modal"
                autoplayWhenInView
                onImageError={() => onImageError?.(activeIndex)}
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

        <aside className="flex min-h-[240px] flex-col gap-4 p-5 pt-14 lg:pt-5">
          <h3 className="font-editorial text-2xl text-black">{productTitle}</h3>
          <span className="text-sm text-neutral-600">
            {activeIndex + 1} / {media.length}
          </span>

          <ProductGalleryThumbs media={media} activeIndex={activeIndex} onSelect={onSelect} className="max-h-[220px]" />

          <p className="text-base text-neutral-500">სურათზე ან ვიდეოზე დაჭერით იხილავ სრულ ზომას.</p>
        </aside>
      </div>
    </div>
  );
}
