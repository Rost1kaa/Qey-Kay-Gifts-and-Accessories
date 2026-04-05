export const COOKIE_CONSENT_STORAGE_KEY = "qey_cookie_consent";
export const COOKIE_CONSENT_COOKIE_NAME = "qey_cookie_consent";

export const COOKIE_CONSENT_VALUES = ["accepted", "declined", "dismissed"] as const;

export type CookieConsentValue = (typeof COOKIE_CONSENT_VALUES)[number];

export function isCookieConsentValue(value: string): value is CookieConsentValue {
  return COOKIE_CONSENT_VALUES.includes(value as CookieConsentValue);
}
