const MEDIA_BASE_FALLBACK = "https://cdn.qey.ge";

const MEDIA_PREFIXES = ["logos/", "hero/", "products/", "videos/"] as const;

function normalizeBaseUrl(rawValue?: string | null) {
  if (!rawValue) {
    return null;
  }

  const value = rawValue.trim();
  if (!value) {
    return null;
  }

  try {
    const parsed = new URL(value);
    if (!["http:", "https:"].includes(parsed.protocol)) {
      return null;
    }

    return parsed.toString().replace(/\/+$/, "");
  } catch {
    return null;
  }
}

function normalizeMediaPath(value: string) {
  const normalized = value
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\.\/+/, "")
    .replace(/^\/+/, "");

  if (!normalized) {
    return "";
  }

  return normalized
    .split("/")
    .filter((segment) => segment !== "" && segment !== "." && segment !== "..")
    .join("/");
}

function isLegacyLocalPath(value: string) {
  return (
    value.startsWith("/images/") ||
    value.startsWith("/brand/") ||
    value.startsWith("/icons/") ||
    value.startsWith("/fonts/")
  );
}

const MEDIA_BASE_URL = normalizeBaseUrl(process.env.NEXT_PUBLIC_MEDIA_URL) ?? MEDIA_BASE_FALLBACK;

export const LEGACY_MEDIA_FALLBACKS = {
  logo: "/brand/logo.png",
  productImage: "/images/products/mosaic-light.svg",
  heroMain: "/images/products/linen-gold.svg",
  heroAccessories: "/images/products/canvas-blush.svg",
  heroHandmade: "/images/products/mosaic-light.svg",
} as const;

export function isHttpUrl(value: string) {
  return /^https?:\/\//i.test(value.trim());
}

export function isMediaCdnPath(value: string) {
  const normalized = normalizeMediaPath(value).toLowerCase();
  if (!normalized) {
    return false;
  }

  return MEDIA_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

export function toMediaCdnUrl(pathOrKey: string) {
  const value = pathOrKey.trim();
  if (!value) {
    return MEDIA_BASE_URL;
  }

  if (isHttpUrl(value)) {
    return value;
  }

  const path = normalizeMediaPath(value);
  if (!path) {
    return MEDIA_BASE_URL;
  }

  return `${MEDIA_BASE_URL}/${path}`;
}

export function resolveMediaUrl(rawValue?: string | null) {
  if (!rawValue) {
    return null;
  }

  const value = rawValue.trim();
  if (!value) {
    return null;
  }

  if (isHttpUrl(value)) {
    return value;
  }

  if (value.startsWith("/")) {
    if (isLegacyLocalPath(value)) {
      return value;
    }

    if (isMediaCdnPath(value)) {
      return toMediaCdnUrl(value);
    }

    return value;
  }

  if (isMediaCdnPath(value)) {
    return toMediaCdnUrl(value);
  }

  return null;
}

export const CDN_MEDIA_DEFAULTS = {
  logo: toMediaCdnUrl("logos/logo.png"),
  productImage: toMediaCdnUrl("products/mosaic-light.svg"),
  heroMain: toMediaCdnUrl("hero/linen-gold.svg"),
  heroAccessories: toMediaCdnUrl("hero/canvas-blush.svg"),
  heroHandmade: toMediaCdnUrl("hero/mosaic-light.svg"),
} as const;

export function getMediaBaseUrl() {
  return MEDIA_BASE_URL;
}
