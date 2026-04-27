"use client";

import type { PropsWithChildren } from "react";

import { CartProvider } from "@/components/providers/cart-provider";
import { ClientErrorListener } from "@/components/providers/client-error-listener";
import { CookieConsentProvider } from "@/components/providers/cookie-consent-provider";
import { WishlistProvider } from "@/components/providers/wishlist-provider";

export function AppProviders({ children }: PropsWithChildren) {
  return (
    <CookieConsentProvider>
      <ClientErrorListener />
      <WishlistProvider>
        <CartProvider>{children}</CartProvider>
      </WishlistProvider>
    </CookieConsentProvider>
  );
}
