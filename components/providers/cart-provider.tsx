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

import { safeLocalStorageGetItem, safeLocalStorageSetItem } from "@/lib/browser-storage";
import { safeJsonParse } from "@/lib/utils";

const STORAGE_KEY = "qey_cart_v1";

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

export function CartProvider({ children }: PropsWithChildren) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    const storedItems = readStoredCartItems();

    setItems((current) => (current.length > 0 ? current : storedItems));
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    safeLocalStorageSetItem(STORAGE_KEY, JSON.stringify(items));
  }, [isHydrated, items]);

  const addItem = useCallback((item: Omit<CartItem, "qty">, qty = 1) => {
    setItems((current) => {
      const existing = current.find((entry) => entry.productId === item.productId);
      if (!existing) {
        return [...current, { ...item, qty }];
      }

      return current.map((entry) =>
        entry.productId === item.productId ? { ...entry, qty: entry.qty + qty } : entry,
      );
    });
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((current) => current.filter((entry) => entry.productId !== productId));
  }, []);

  const updateQty = useCallback((productId: string, qty: number) => {
    setItems((current) =>
      current
        .map((entry) => (entry.productId === productId ? { ...entry, qty: Math.max(1, qty) } : entry))
        .filter((entry) => entry.qty > 0),
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const clearPurchasedItems = useCallback((productIds: string[]) => {
    if (!Array.isArray(productIds) || productIds.length === 0) {
      return;
    }

    const purchasedSet = new Set(productIds);
    setItems((current) => current.filter((entry) => !purchasedSet.has(entry.productId)));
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
