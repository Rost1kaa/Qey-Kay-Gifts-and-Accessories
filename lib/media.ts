import { normalizeImageUrl } from "@/lib/normalizeImageUrl";
import { isHttpUrl, resolveMediaUrl } from "@/lib/media-url";
import type { ProductMediaInput } from "@/lib/data/repository-types";
import type { ProductMediaType } from "@/lib/types";

export function getMediaTypeFromFile(file: File): ProductMediaType | null {
  if (file.type.startsWith("image/")) {
    return "image";
  }
  if (file.type === "video/mp4") {
    return "video";
  }
  return null;
}

export function isDirectVideoUrl(url: string) {
  return /\.(mp4|webm|ogg)(\?.*)?$/i.test(url);
}

export function isYoutubeUrl(url: string) {
  return /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)/i.test(url);
}

export function getYoutubeEmbedUrl(url: string) {
  try {
    const parsed = new URL(url);

    if (parsed.hostname.includes("youtu.be")) {
      const id = parsed.pathname.replace("/", "");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }

    if (parsed.hostname.includes("youtube.com")) {
      if (parsed.pathname.startsWith("/embed/")) {
        return url;
      }

      const id = parsed.searchParams.get("v");
      return id ? `https://www.youtube.com/embed/${id}` : null;
    }

    return null;
  } catch {
    return null;
  }
}

export function normalizeVideoMediaUrl(rawValue?: string | null) {
  if (!rawValue) {
    return null;
  }

  const value = rawValue.trim();
  if (!value) {
    return null;
  }

  if (isYoutubeUrl(value)) {
    return value;
  }

  const resolved = resolveMediaUrl(value);
  if (resolved && isDirectVideoUrl(resolved)) {
    return resolved;
  }

  if ((isHttpUrl(value) || value.startsWith("/")) && isDirectVideoUrl(value)) {
    return value;
  }

  if (!resolved) {
    return null;
  }

  return isDirectVideoUrl(resolved) ? resolved : null;
}

export function normalizeAdminMediaInput(
  media: Array<{ url: string; type: ProductMediaType; position: number }>,
): ProductMediaInput[] {
  return media
    .map((item, index) => {
      const url = item.url.trim();
      if (!url) {
        return null;
      }

      if (item.type === "image") {
        const normalizedImage = normalizeImageUrl(url);
        if (!normalizedImage) {
          return null;
        }

        return {
          type: "image" as const,
          url: normalizedImage,
          position: index + 1,
        };
      }

      const normalizedVideo = normalizeVideoMediaUrl(url);
      if (!normalizedVideo) {
        return null;
      }

      return {
        type: "video" as const,
        url: normalizedVideo,
        position: index + 1,
      };
    })
    .filter((item): item is ProductMediaInput => Boolean(item));
}
