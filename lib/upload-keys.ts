const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const IMAGE_EXT_BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

function slugifySegment(value: string) {
  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

  return normalized || "file";
}

function getNameExtension(name: string) {
  const match = name.trim().toLowerCase().match(/\.([a-z0-9]+)$/);
  return match?.[1] ?? null;
}

function resolveImageExtension(fileName: string, mimeType: string) {
  const fromMime = IMAGE_EXT_BY_MIME[mimeType];
  if (fromMime) {
    return fromMime;
  }

  const fromName = getNameExtension(fileName);
  if (fromName && ["jpg", "jpeg", "png", "webp"].includes(fromName)) {
    return fromName === "jpeg" ? "jpg" : fromName;
  }

  return "jpg";
}

function normalizeProductSegment(productId?: string | null) {
  const value = productId?.trim();
  if (value && UUID_REGEX.test(value)) {
    return value.toLowerCase();
  }
  return "draft";
}

export type ImageUploadScope = "products" | "hero" | "logos";

export function parseImageUploadScope(rawValue?: string | null): ImageUploadScope {
  if (rawValue === "hero") {
    return "hero";
  }
  if (rawValue === "logos") {
    return "logos";
  }
  return "products";
}

export function createImageObjectKey(options: {
  fileName: string;
  mimeType: string;
  scope: ImageUploadScope;
  productId?: string | null;
  name?: string | null;
}) {
  const ext = resolveImageExtension(options.fileName, options.mimeType);
  const rawName = options.name?.trim() || options.fileName;
  const safeName = slugifySegment(rawName);
  const timestamp = Date.now();

  if (options.scope === "hero") {
    return `hero/${safeName}.${ext}`;
  }

  if (options.scope === "logos") {
    return `logos/${safeName}.${ext}`;
  }

  return `products/${normalizeProductSegment(options.productId)}/${timestamp}-${safeName}.${ext}`;
}

export function createVideoObjectKey(options: {
  fileName: string;
  productId?: string | null;
  name?: string | null;
}) {
  const rawName = options.name?.trim() || options.fileName;
  const safeName = slugifySegment(rawName);
  const timestamp = Date.now();

  return `videos/${normalizeProductSegment(options.productId)}/${timestamp}-${safeName}.mp4`;
}
