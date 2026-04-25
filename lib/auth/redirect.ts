const DEFAULT_AUTH_REDIRECT_PATH = "/account";

export function normalizeAuthRedirectPath(
  value: string | null | undefined,
  fallback = DEFAULT_AUTH_REDIRECT_PATH,
) {
  if (!value) {
    return fallback;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return fallback;
  }

  return trimmed.startsWith("/") ? trimmed : fallback;
}

export function buildAuthPageHref(basePath: "/auth/login" | "/auth/signup", redirectTo?: string | null) {
  const normalized = normalizeAuthRedirectPath(redirectTo);

  if (normalized === DEFAULT_AUTH_REDIRECT_PATH) {
    return basePath;
  }

  return `${basePath}?redirect=${encodeURIComponent(normalized)}`;
}
