interface CloudinaryTransformOptions {
  width?: number;
  height?: number;
  crop?: "fill" | "limit";
}

export function getCloudinaryOptimizedUrl(
  rawUrl: string,
  options: CloudinaryTransformOptions = {},
) {
  if (!rawUrl) {
    return rawUrl;
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return rawUrl;
  }

  if (parsed.hostname !== "res.cloudinary.com") {
    return rawUrl;
  }

  const uploadMarker = "/image/upload/";
  const markerIndex = parsed.pathname.indexOf(uploadMarker);
  if (markerIndex === -1) {
    return rawUrl;
  }

  const width = options.width ?? 800;
  const height = options.height;
  const crop = options.crop ?? "fill";

  const transformParts = [`f_auto`, `q_auto`, `c_${crop}`, `w_${Math.max(1, width)}`];
  if (height) {
    transformParts.push(`h_${Math.max(1, height)}`);
  }

  const before = parsed.pathname.slice(0, markerIndex + uploadMarker.length);
  const after = parsed.pathname.slice(markerIndex + uploadMarker.length);
  parsed.pathname = `${before}${transformParts.join(",")}/${after}`;

  return parsed.toString();
}
