"use client";

import type { PropsWithChildren } from "react";

import { AuthSessionProvider } from "@/components/providers/auth-session-provider";
import { CartProvider } from "@/components/providers/cart-provider";
import { ClientErrorListener } from "@/components/providers/client-error-listener";
import { CookieConsentProvider } from "@/components/providers/cookie-consent-provider";
import { WishlistProvider } from "@/components/providers/wishlist-provider";

interface AppProvidersProps extends PropsWithChildren {
  initialUserId?: string | null;
}

export function AppProviders({ children, initialUserId = null }: AppProvidersProps) {
  return (
    <CookieConsentProvider>
      <ClientErrorListener />
      <AuthSessionProvider initialUserId={initialUserId}>
        <WishlistProvider>
          <CartProvider>{children}</CartProvider>
        </WishlistProvider>
      </AuthSessionProvider>
    </CookieConsentProvider>
  );
}
