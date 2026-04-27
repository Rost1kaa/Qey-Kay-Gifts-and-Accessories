"use client";

import { createBrowserClient } from "@supabase/ssr";

import { isSupabaseBrowserConfigured, publicEnv } from "@/lib/public-env";

export function createSupabaseBrowserClient() {
  if (!isSupabaseBrowserConfigured) {
    throw new Error("Supabase browser client is not configured");
  }

  return createBrowserClient(
    publicEnv.NEXT_PUBLIC_SUPABASE_URL!,
    publicEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
