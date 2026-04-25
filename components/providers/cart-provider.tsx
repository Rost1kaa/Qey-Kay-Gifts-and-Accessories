"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type PropsWithChildren,
} from "react";

import {
  safeLocalStorageGetItem,
  safeLocalStorageRemoveItem,
  safeLocalStorageSetItem,
} from "@/lib/browser-storage";
import { safeJsonParse } from "@/lib/utils";

const STORAGE_KEY = "qey_cart_v1";
const CART_STORAGE_EVENT = "qey:cart-storage";

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  priceGel: number;
  imageUrl: string;
  qty: number;
}

interface CartContextValue {
  items: CartItem[];
  totalQty: number;
  totalGel: number;
  addItem: (item: Omit<CartItem, "qty">, qty?: number) => void;
  removeItem: (productId: string) => void;
  updateQty: (productId: string, qty: number) => void;
  clearCart: () => void;
  clearPurchasedItems: (productIds: string[]) => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function readStoredCartItems() {
  const raw = safeLocalStorageGetItem(STORAGE_KEY);
  if (!raw) {
    return [] as CartItem[];
  }

  const parsed = safeJsonParse<CartItem[]>(raw, []);
  return Array.isArray(parsed) ? parsed : [];
}

function emitCartStorageChange() {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new Event(CART_STORAGE_EVENT));
}

function writeStoredCartItems(items: CartItem[]) {
  if (items.length === 0) {
    safeLocalStorageRemoveItem(STORAGE_KEY);
  } else {
    safeLocalStorageSetItem(STORAGE_KEY, JSON.stringify(items));
  }

  emitCartStorageChange();
}

function updateStoredCartItems(updater: (current: CartItem[]) => CartItem[]) {
  const nextItems = updater(readStoredCartItems());
  writeStoredCartItems(nextItems);
}

function subscribeToCartStore(onStoreChange: () => void) {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === STORAGE_KEY) {
      onStoreChange();
    }
  };
  const handleCartChange = () => onStoreChange();

  window.addEventListener("storage", handleStorage);
  window.addEventListener(CART_STORAGE_EVENT, handleCartChange);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(CART_STORAGE_EVENT, handleCartChange);
  };
}

export function CartProvider({ children }: PropsWithChildren) {
  const items = useSyncExternalStore(subscribeToCartStore, readStoredCartItems, () => [] as CartItem[]);

  const addItem = useCallback((item: Omit<CartItem, "qty">, qty = 1) => {
    updateStoredCartItems((current) => {
      const existing = current.find((entry) => entry.productId === item.productId);
      if (!existing) {
        return [...current, { ...item, qty: Math.max(1, qty) }];
      }

      return current.map((entry) =>
        entry.productId === item.productId ? { ...entry, qty: entry.qty + Math.max(1, qty) } : entry,
      );
    });
  }, []);

  const removeItem = useCallback((productId: string) => {
    updateStoredCartItems((current) => current.filter((entry) => entry.productId !== productId));
  }, []);

  const updateQty = useCallback((productId: string, qty: number) => {
    updateStoredCartItems((current) =>
      current
        .map((entry) => (entry.productId === productId ? { ...entry, qty: Math.max(1, qty) } : entry))
        .filter((entry) => entry.qty > 0),
    );
  }, []);

  const clearCart = useCallback(() => {
    writeStoredCartItems([]);
  }, []);

  const clearPurchasedItems = useCallback((productIds: string[]) => {
    if (!Array.isArray(productIds) || productIds.length === 0) {
      return;
    }

    const purchasedSet = new Set(productIds);
    updateStoredCartItems((current) => current.filter((entry) => !purchasedSet.has(entry.productId)));
  }, []);

  const value = useMemo(
    () => ({
      items,
      totalQty: items.reduce((acc, item) => acc + item.qty, 0),
      totalGel: items.reduce((acc, item) => acc + item.qty * item.priceGel, 0),
      addItem,
      removeItem,
      updateQty,
      clearCart,
      clearPurchasedItems,
    }),
    [items, addItem, removeItem, updateQty, clearCart, clearPurchasedItems],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}
