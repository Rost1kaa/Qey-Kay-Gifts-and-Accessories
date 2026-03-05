import { normalizeImageUrl } from "@/lib/normalizeImageUrl";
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

      if (!isDirectVideoUrl(url) && !isYoutubeUrl(url)) {
        return null;
      }

      return {
        type: "video" as const,
        url,
        position: index + 1,
      };
    })
    .filter((item): item is ProductMediaInput => Boolean(item));
}
