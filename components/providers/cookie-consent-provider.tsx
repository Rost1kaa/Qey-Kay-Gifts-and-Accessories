"use client";

import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";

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

export function CookieConsentProvider({ children }: PropsWithChildren) {
  const [consent, setConsentState] = useState<CookieConsentState | null>(null);
  const [isDismissedState, setIsDismissedState] = useState(false);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    setConsentState(getConsent());
    setIsDismissedState(isDismissed());
    setIsReady(true);
  }, []);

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
        setConsentState(nextConsent);
        setIsDismissedState(false);
      },
      acceptNecessaryOnly: () => {
        const nextConsent = createNecessaryOnlyConsent("necessary_only");
        setConsent(nextConsent);
        setConsentState(nextConsent);
        setIsDismissedState(false);
      },
      reject: () => {
        const nextConsent = createNecessaryOnlyConsent("rejected");
        setConsent(nextConsent);
        setConsentState(nextConsent);
        setIsDismissedState(false);
      },
      dismiss: () => {
        setDismissedConsent();
        setIsDismissedState(true);
      },
      reopen: () => {
        clearDismissedConsent();
        setIsDismissedState(false);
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
