"use client";

import { createContext, useContext, useMemo, useSyncExternalStore, type PropsWithChildren } from "react";

import {
  clearDismissedConsent,
  createAcceptedConsent,
  createNecessaryOnlyConsent,
  getConsent,
  isDismissed,
  setConsent,
  setDismissedConsent,
  type CookieConsentState,
} from "@/lib/cookies/consent";

interface CookieConsentContextValue {
  consent: CookieConsentState | null;
  showBanner: boolean;
  canUseAnalytics: boolean;
  canUseFunctional: boolean;
  canUseMarketing: boolean;
  isReady: boolean;
  acceptAll: () => void;
  acceptNecessaryOnly: () => void;
  reject: () => void;
  dismiss: () => void;
  reopen: () => void;
}

const CookieConsentContext = createContext<CookieConsentContextValue | null>(null);
const COOKIE_CONSENT_CHANGE_EVENT = "qey-cookie-consent-change";

function subscribeToCookieConsent(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const handleChange = () => {
    onStoreChange();
  };

  window.addEventListener(COOKIE_CONSENT_CHANGE_EVENT, handleChange);
  window.addEventListener("storage", handleChange);

  return () => {
    window.removeEventListener(COOKIE_CONSENT_CHANGE_EVENT, handleChange);
    window.removeEventListener("storage", handleChange);
  };
}

function getCookieConsentSnapshot() {
  return {
    consent: getConsent(),
    isDismissed: isDismissed(),
    isReady: true,
  };
}

function getCookieConsentServerSnapshot() {
  return {
    consent: null,
    isDismissed: false,
    isReady: false,
  };
}

function notifyCookieConsentChange() {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new Event(COOKIE_CONSENT_CHANGE_EVENT));
}

export function CookieConsentProvider({ children }: PropsWithChildren) {
  const { consent, isDismissed: isDismissedState, isReady } = useSyncExternalStore(
    subscribeToCookieConsent,
    getCookieConsentSnapshot,
    getCookieConsentServerSnapshot,
  );

  const value = useMemo<CookieConsentContextValue>(
    () => ({
      consent,
      showBanner: !consent && !isDismissedState,
      canUseAnalytics: Boolean(consent?.analytics),
      canUseFunctional: Boolean(consent?.functional),
      canUseMarketing: Boolean(consent?.marketing),
      isReady,
      acceptAll: () => {
        const nextConsent = createAcceptedConsent();
        setConsent(nextConsent);
        notifyCookieConsentChange();
      },
      acceptNecessaryOnly: () => {
        const nextConsent = createNecessaryOnlyConsent("necessary_only");
        setConsent(nextConsent);
        notifyCookieConsentChange();
      },
      reject: () => {
        const nextConsent = createNecessaryOnlyConsent("rejected");
        setConsent(nextConsent);
        notifyCookieConsentChange();
      },
      dismiss: () => {
        setDismissedConsent();
        notifyCookieConsentChange();
      },
      reopen: () => {
        clearDismissedConsent();
        notifyCookieConsentChange();
      },
    }),
    [consent, isDismissedState, isReady],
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
