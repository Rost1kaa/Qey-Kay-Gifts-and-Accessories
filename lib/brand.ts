import { CDN_MEDIA_DEFAULTS, LEGACY_MEDIA_FALLBACKS } from "@/lib/media-url";

export const SITE_FULL_NAME = "Qey / ქეი / საჩუქრები და აქსესუარები";

export const BRAND = {
  logoSrc: LEGACY_MEDIA_FALLBACKS.logo,
  logoFallbackSrc: CDN_MEDIA_DEFAULTS.logo,
  alt: "Qey",
  tagline: SITE_FULL_NAME,
} as const;
