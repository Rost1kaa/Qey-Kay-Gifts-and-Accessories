"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";

import type { ProductWithPrimaryImage } from "@/lib/data/products";
import { WISHLIST_LOCAL_STORAGE_KEY } from "@/lib/wishlist/constants";
import { safeJsonParse } from "@/lib/utils";

type WishlistMode = "loading" | "guest" | "auth";

interface WishlistContextValue {
  wishedIds: string[];
  items: ProductWithPrimaryImage[];
  total: number;
  isLoading: boolean;
  isAuthenticated: boolean;
  isWished: (productId: string) => boolean;
  toggleWishlist: (productId: string) => Promise<void>;
  removeFromWishlist: (productId: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextValue | undefined>(undefined);

function uniqIds(ids: string[]) {
  return Array.from(new Set(ids.filter(isUuid)));
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function readGuestWishlist() {
  if (typeof window === "undefined") {
    return [] as string[];
  }

  const raw = localStorage.getItem(WISHLIST_LOCAL_STORAGE_KEY);
  if (raw) {
    return uniqIds(safeJsonParse<string[]>(raw, []));
  }

  // Legacy migration: old keys were saved as `qey_wishlist_<productId>=1`.
  const legacyIds: string[] = [];
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (!key || !key.startsWith("qey_wishlist_")) {
      continue;
    }

    const value = localStorage.getItem(key);
    if (value !== "1") {
      continue;
    }

    legacyIds.push(key.replace("qey_wishlist_", ""));
  }

  const normalizedLegacyIds = uniqIds(legacyIds);
  if (normalizedLegacyIds.length > 0) {
    writeGuestWishlist(normalizedLegacyIds);
  }

  return normalizedLegacyIds;
}

function writeGuestWishlist(ids: string[]) {
  if (typeof window === "undefined") {
    return;
  }

  localStorage.setItem(WISHLIST_LOCAL_STORAGE_KEY, JSON.stringify(uniqIds(ids)));
}

async function fetchGuestProducts(ids: string[]) {
  if (ids.length === 0) {
    return [] as ProductWithPrimaryImage[];
  }

  const response = await fetch(`/api/wishlist/resolve?ids=${encodeURIComponent(ids.join(","))}`, {
    cache: "no-store",
  });

  if (!response.ok) {
    return [] as ProductWithPrimaryImage[];
  }

  const payload = (await response.json().catch(() => ({}))) as { items?: ProductWithPrimaryImage[] };
  return payload.items ?? [];
}

export function WishlistProvider({ children }: PropsWithChildren) {
  const [mode, setMode] = useState<WishlistMode>("loading");
  const [wishedIds, setWishedIds] = useState<string[]>([]);
  const [items, setItems] = useState<ProductWithPrimaryImage[]>([]);

  const refreshAuthWishlist = useCallback(async () => {
    const response = await fetch("/api/wishlist", { cache: "no-store" });
    if (response.status === 401) {
      throw new Error("unauthorized");
    }
    if (!response.ok) {
      throw new Error("failed");
    }

    const payload = (await response.json().catch(() => ({}))) as { items?: ProductWithPrimaryImage[] };
    const nextItems = payload.items ?? [];

    setMode("auth");
    setItems(nextItems);
    setWishedIds(nextItems.map((item) => item.id));
  }, []);

  const refreshGuestWishlist = useCallback(async () => {
    const guestIds = readGuestWishlist();
    const guestItems = await fetchGuestProducts(guestIds);

    setMode("guest");
    setWishedIds(guestIds);
    setItems(guestItems);
  }, []);

  const refresh = useCallback(async () => {
    if (mode === "guest") {
      await refreshGuestWishlist();
      return;
    }

    try {
      await refreshAuthWishlist();
    } catch {
      await refreshGuestWishlist();
    }
  }, [mode, refreshAuthWishlist, refreshGuestWishlist]);

  useEffect(() => {
    let disposed = false;

    async function bootstrap() {
      const guestIds = readGuestWishlist();

      try {
        const response = await fetch("/api/wishlist", { cache: "no-store" });

        if (response.status === 401) {
          if (disposed) {
            return;
          }

          const guestItems = await fetchGuestProducts(guestIds);
          if (disposed) {
            return;
          }

          setMode("guest");
          setWishedIds(guestIds);
          setItems(guestItems);
          return;
        }

        if (!response.ok) {
          throw new Error("failed");
        }

        const payload = (await response.json().catch(() => ({}))) as { items?: ProductWithPrimaryImage[] };
        const serverItems = payload.items ?? [];
        const serverIds = new Set(serverItems.map((item) => item.id));
        const missingGuestIds = guestIds.filter((id) => !serverIds.has(id));
        let mergedGuestItems = false;

        if (missingGuestIds.length > 0) {
          const responses = await Promise.all(
            missingGuestIds.map((productId) =>
              fetch("/api/wishlist", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({ productId }),
              }),
            ),
          );

          mergedGuestItems = responses.every((response) => response.ok);
          if (mergedGuestItems) {
            writeGuestWishlist([]);
          }
        }

        if (disposed) {
          return;
        }

        if (missingGuestIds.length > 0 && mergedGuestItems) {
          await refreshAuthWishlist();
          return;
        }

        if (missingGuestIds.length > 0 && !mergedGuestItems) {
          const unresolvedGuestItems = await fetchGuestProducts(missingGuestIds);
          if (disposed) {
            return;
          }

          const nextItems = [
            ...serverItems,
            ...unresolvedGuestItems.filter((item) => !serverIds.has(item.id)),
          ];

          setMode("auth");
          setItems(nextItems);
          setWishedIds(uniqIds([...nextItems.map((item) => item.id), ...missingGuestIds]));
          return;
        }

        setMode("auth");
        setItems(serverItems);
        setWishedIds(serverItems.map((item) => item.id));
      } catch {
        if (disposed) {
          return;
        }

        const fallbackItems = await fetchGuestProducts(guestIds);
        if (disposed) {
          return;
        }

        setMode("guest");
        setWishedIds(guestIds);
        setItems(fallbackItems);
      }
    }

    void bootstrap();

    return () => {
      disposed = true;
    };
  }, [refreshAuthWishlist]);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!productId || mode === "loading") {
        return;
      }

      const alreadySaved = wishedIds.includes(productId);

      if (mode === "guest") {
        const nextIds = alreadySaved
          ? wishedIds.filter((id) => id !== productId)
          : [productId, ...wishedIds];

        setWishedIds(nextIds);
        writeGuestWishlist(nextIds);

        const guestItems = await fetchGuestProducts(nextIds);
        setItems(guestItems);
        return;
      }

      setWishedIds((current) =>
        alreadySaved ? current.filter((id) => id !== productId) : uniqIds([productId, ...current]),
      );
      if (alreadySaved) {
        setItems((current) => current.filter((item) => item.id !== productId));
      }

      const response = await fetch(
        alreadySaved ? `/api/wishlist?productId=${encodeURIComponent(productId)}` : "/api/wishlist",
        alreadySaved
          ? {
              method: "DELETE",
            }
          : {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({ productId }),
            },
      );

      if (response.status === 401) {
        if (typeof window !== "undefined") {
          window.location.href = "/register";
        }
        return;
      }

      if (!response.ok) {
        await refresh();
        return;
      }

      await refreshAuthWishlist();
    },
    [mode, refresh, refreshAuthWishlist, wishedIds],
  );

  const removeFromWishlist = useCallback(
    async (productId: string) => {
      if (!wishedIds.includes(productId)) {
        return;
      }

      await toggleWishlist(productId);
    },
    [toggleWishlist, wishedIds],
  );

  const value = useMemo<WishlistContextValue>(
    () => ({
      wishedIds,
      items,
      total: wishedIds.length,
      isLoading: mode === "loading",
      isAuthenticated: mode === "auth",
      isWished: (productId: string) => wishedIds.includes(productId),
      toggleWishlist,
      removeFromWishlist,
      refresh,
    }),
    [items, mode, refresh, removeFromWishlist, toggleWishlist, wishedIds],
  );

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}

export function useWishlist() {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used inside WishlistProvider");
  }

  return context;
}
