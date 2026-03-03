const DIRECT_IMAGE_EXTENSION = /\.(jpg|jpeg|png|webp)(\?.*)?$/i;
const IMGUR_ID_REGEX = /^[a-zA-Z0-9]{5,12}$/;

function normalizeImgurPath(pathname: string) {
  const cleanPath = pathname.replace(/^\/+|\/+$/g, "");
  if (!cleanPath) {
    return null;
  }

  const segments = cleanPath.split("/");
  if (segments.length > 1 && (segments[0] === "a" || segments[0] === "gallery")) {
    return null;
  }

  const candidate = segments[segments.length - 1];
  const [id, extension] = candidate.split(".");

  if (!IMGUR_ID_REGEX.test(id)) {
    return null;
  }

  const ext = extension && /^(jpg|jpeg|png|webp)$/i.test(extension) ? extension.toLowerCase() : "jpg";
  return `https://i.imgur.com/${id}.${ext}`;
}

export function normalizeImageUrl(rawValue?: string | null) {
  if (!rawValue) {
    return null;
  }

  const value = rawValue.trim();
  if (!value) {
    return null;
  }

  if (value.startsWith("/")) {
    return value;
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return null;
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (host === "imgur.com" || host === "www.imgur.com") {
    return normalizeImgurPath(parsed.pathname);
  }

  if (host === "i.imgur.com") {
    if (!DIRECT_IMAGE_EXTENSION.test(parsed.pathname)) {
      const withoutSlash = parsed.pathname.replace(/^\/+|\/+$/g, "");
      if (!IMGUR_ID_REGEX.test(withoutSlash)) {
        return null;
      }
      return `https://i.imgur.com/${withoutSlash}.jpg`;
    }
    return parsed.toString();
  }

  if (DIRECT_IMAGE_EXTENSION.test(parsed.pathname)) {
    return parsed.toString();
  }

  if (host.endsWith(".supabase.co")) {
    return parsed.toString();
  }

  return null;
}

