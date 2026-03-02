"use client";

import type { PropsWithChildren } from "react";

import { CartProvider } from "@/components/providers/cart-provider";

export function AppProviders({ children }: PropsWithChildren) {
  return <CartProvider>{children}</CartProvider>;
}
