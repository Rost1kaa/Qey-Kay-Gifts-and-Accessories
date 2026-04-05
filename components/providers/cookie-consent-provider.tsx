"use client";

import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";

import {
  COOKIE_CONSENT_COOKIE_NAME,
  COOKIE_CONSENT_STORAGE_KEY,
  isCookieConsentValue,
  type CookieConsentValue,
} from "@/lib/cookie-consent";

interface CookieConsentContextValue {
  consent: CookieConsentValue | null;
  canUseAnalytics: boolean;
  isReady: boolean;
  accept: () => void;
  decline: () => void;
  dismiss: () => void;
}

const CookieConsentContext = createContext<CookieConsentContextValue | null>(null);

function readCookieConsentFromCookie() {
  if (typeof document === "undefined") {
    return null;
  }

  const cookieEntry = document.cookie
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${COOKIE_CONSENT_COOKIE_NAME}=`));

  if (!cookieEntry) {
    return null;
  }

  const value = decodeURIComponent(cookieEntry.split("=")[1] ?? "");
  return isCookieConsentValue(value) ? value : null;
}

function persistCookieConsent(value: CookieConsentValue) {
  try {
    localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, value);
  } catch (error) {
    console.error("Failed to store cookie consent in localStorage", error);
  }

  document.cookie = `${COOKIE_CONSENT_COOKIE_NAME}=${encodeURIComponent(value)}; path=/; max-age=31536000; SameSite=Lax`;
}

export function CookieConsentProvider({ children }: PropsWithChildren) {
  const [consent, setConsent] = useState<CookieConsentValue | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    try {
      const storedValue = localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
      if (storedValue && isCookieConsentValue(storedValue)) {
        setConsent(storedValue);
      } else {
        setConsent(readCookieConsentFromCookie());
      }
    } catch (error) {
      console.error("Failed to read cookie consent", error);
      setConsent(readCookieConsentFromCookie());
    } finally {
      setIsReady(true);
    }
  }, []);

  const value = useMemo<CookieConsentContextValue>(
    () => ({
      consent,
      canUseAnalytics: consent === "accepted",
      isReady,
      accept: () => {
        persistCookieConsent("accepted");
        setConsent("accepted");
      },
      decline: () => {
        persistCookieConsent("declined");
        setConsent("declined");
      },
      dismiss: () => {
        persistCookieConsent("dismissed");
        setConsent("dismissed");
      },
    }),
    [consent, isReady],
  );

  return <CookieConsentContext.Provider value={value}>{children}</CookieConsentContext.Provider>;
}

export function useCookieConsent() {
  const context = useContext(CookieConsentContext);

  if (!context) {
    throw new Error("useCookieConsent must be used within CookieConsentProvider");
  }

  return context;
}
