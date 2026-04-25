"use client";

import { resolveMediaUrl } from "@/lib/media-url";
import type { ProductMediaType } from "@/lib/types";

interface PreloadableMedia {
  url: string;
  type: ProductMediaType;
}

const preloadedImages = new Set<string>();
const preloadedVideoHints = new Set<string>();

function isDirectVideoUrl(url: string) {
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(url);
}

export function preloadImage(url: string) {
  const resolved = resolveMediaUrl(url);
  if (typeof window === "undefined" || !resolved || preloadedImages.has(resolved)) {
    return;
  }

  const image = new Image();
  image.decoding = "async";
  image.src = resolved;
  preloadedImages.add(resolved);
}

export function preloadVideo(url: string) {
  const resolved = resolveMediaUrl(url);
  if (
    typeof document === "undefined" ||
    !resolved ||
    preloadedVideoHints.has(resolved) ||
    !isDirectVideoUrl(resolved)
  ) {
    return;
  }

  const link = document.createElement("link");
  link.rel = "preload";
  link.as = "video";
  link.href = resolved;
  link.crossOrigin = "anonymous";
  document.head.appendChild(link);
  preloadedVideoHints.add(resolved);

  window.setTimeout(() => {
    if (link.parentNode) {
      link.parentNode.removeChild(link);
    }
  }, 10_000);
}

export function preloadAdjacentMedia(items: PreloadableMedia[], index: number) {
  if (typeof window === "undefined" || items.length <= 1 || index < 0 || index >= items.length) {
    return;
  }

  const previous = items[(index - 1 + items.length) % items.length];
  const next = items[(index + 1) % items.length];

  [previous, next].forEach((item) => {
    if (!item) {
      return;
    }

    if (item.type === "image") {
      preloadImage(item.url);
      return;
    }

    preloadVideo(item.url);
  });
}
