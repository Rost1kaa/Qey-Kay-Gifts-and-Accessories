import { safeJsonParse } from "@/lib/utils";

export const COOKIE_CONSENT_STORAGE_KEY = "qey_cookie_consent";
export const COOKIE_CONSENT_COOKIE_NAME = "qey_cookie_consent";
export const COOKIE_CONSENT_DISMISSED_STORAGE_KEY = "qey_cookie_consent_dismissed";
export const COOKIE_CONSENT_DISMISSED_COOKIE_NAME = "qey_cookie_consent_dismissed";
export const COOKIE_CONSENT_MAX_AGE = 60 * 60 * 24 * 365;

export const COOKIE_CONSENT_DECISIONS = ["accepted", "necessary_only", "rejected"] as const;

export type CookieConsentDecision = (typeof COOKIE_CONSENT_DECISIONS)[number];

export interface CookieConsentState {
  necessary: true;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
  decision: CookieConsentDecision;
}

type LegacyCookieConsentValue = "accepted" | "declined" | "dismissed";

export function createAcceptedConsent(): CookieConsentState {
  return {
    necessary: true,
    functional: true,
    analytics: true,
    marketing: true,
    decision: "accepted",
  };
}

export function createNecessaryOnlyConsent(decision: "necessary_only" | "rejected" = "necessary_only"): CookieConsentState {
  return {
    necessary: true,
    functional: false,
    analytics: false,
    marketing: false,
    decision,
  };
}

function isCookieConsentDecision(value: unknown): value is CookieConsentDecision {
  return typeof value === "string" && COOKIE_CONSENT_DECISIONS.includes(value as CookieConsentDecision);
}

function isLegacyCookieConsentValue(value: unknown): value is LegacyCookieConsentValue {
  return value === "accepted" || value === "declined" || value === "dismissed";
}

export function isCookieConsentState(value: unknown): value is CookieConsentState {
  if (!value || typeof value !== "object") {
    return false;
  }

  const record = value as Record<string, unknown>;

  return (
    record.necessary === true &&
    typeof record.functional === "boolean" &&
    typeof record.analytics === "boolean" &&
    typeof record.marketing === "boolean" &&
    isCookieConsentDecision(record.decision)
  );
}

function readStorageValue(key: string) {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage.getItem(key);
  } catch (error) {
    console.error(`Failed to read localStorage key "${key}"`, error);
    return null;
  }
}

function writeStorageValue(key: string, value: string) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(key, value);
  } catch (error) {
    console.error(`Failed to write localStorage key "${key}"`, error);
  }
}

function removeStorageValue(key: string) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.removeItem(key);
  } catch (error) {
    console.error(`Failed to remove localStorage key "${key}"`, error);
  }
}

function readCookieValue(name: string) {
  if (typeof document === "undefined") {
    return null;
  }

  const entry = document.cookie
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${name}=`));

  return entry ? decodeURIComponent(entry.split("=")[1] ?? "") : null;
}

function writeCookieValue(name: string, value: string) {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${COOKIE_CONSENT_MAX_AGE}; SameSite=Lax`;
}

function removeCookieValue(name: string) {
  if (typeof document === "undefined") {
    return;
  }

  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
}

function parseConsentValue(rawValue: string | null) {
  if (!rawValue) {
    return null;
  }

  if (isLegacyCookieConsentValue(rawValue)) {
    if (rawValue === "accepted") {
      return createAcceptedConsent();
    }

    if (rawValue === "declined") {
      return createNecessaryOnlyConsent("rejected");
    }

    return null;
  }

  const parsedValue = safeJsonParse<unknown>(rawValue, null);
  return isCookieConsentState(parsedValue) ? parsedValue : null;
}

function readConsentValue() {
  return parseConsentValue(readStorageValue(COOKIE_CONSENT_STORAGE_KEY) ?? readCookieValue(COOKIE_CONSENT_COOKIE_NAME));
}

export function getConsent() {
  return readConsentValue();
}

export const getCookieConsent = getConsent;

export function setConsent(consent: CookieConsentState) {
  const serializedConsent = JSON.stringify(consent);

  writeStorageValue(COOKIE_CONSENT_STORAGE_KEY, serializedConsent);
  writeCookieValue(COOKIE_CONSENT_COOKIE_NAME, serializedConsent);
  clearDismissedConsent();
}

export function clearConsent() {
  removeStorageValue(COOKIE_CONSENT_STORAGE_KEY);
  removeCookieValue(COOKIE_CONSENT_COOKIE_NAME);
}

export function hasAcceptedAll(consent = getConsent()) {
  return Boolean(consent && consent.decision === "accepted" && consent.functional && consent.analytics && consent.marketing);
}

export function isNecessaryOnly(consent = getConsent()) {
  return Boolean(
    consent &&
      consent.necessary &&
      !consent.functional &&
      !consent.analytics &&
      !consent.marketing &&
      consent.decision === "necessary_only",
  );
}

export function isRejected(consent = getConsent()) {
  return Boolean(
    consent &&
      consent.necessary &&
      !consent.functional &&
      !consent.analytics &&
      !consent.marketing &&
      consent.decision === "rejected",
  );
}

export function isDismissed() {
  const explicitDismissedValue =
    readStorageValue(COOKIE_CONSENT_DISMISSED_STORAGE_KEY) ?? readCookieValue(COOKIE_CONSENT_DISMISSED_COOKIE_NAME);

  if (explicitDismissedValue === "1") {
    return true;
  }

  const legacyConsentValue = readStorageValue(COOKIE_CONSENT_STORAGE_KEY) ?? readCookieValue(COOKIE_CONSENT_COOKIE_NAME);
  return legacyConsentValue === "dismissed";
}

export function setDismissedConsent() {
  writeStorageValue(COOKIE_CONSENT_DISMISSED_STORAGE_KEY, "1");
  writeCookieValue(COOKIE_CONSENT_DISMISSED_COOKIE_NAME, "1");
}

export function clearDismissedConsent() {
  removeStorageValue(COOKIE_CONSENT_DISMISSED_STORAGE_KEY);
  removeCookieValue(COOKIE_CONSENT_DISMISSED_COOKIE_NAME);
}
