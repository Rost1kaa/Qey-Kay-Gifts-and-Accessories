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
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: PropsWithChildren) {
  const [items, setItems] = useState<CartItem[]>(() => {
    if (typeof window === "undefined") {
      return [];
    }

    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }

    return safeJsonParse<CartItem[]>(raw, []);
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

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

  const value = useMemo(
    () => ({
      items,
      totalQty: items.reduce((acc, item) => acc + item.qty, 0),
      totalGel: items.reduce((acc, item) => acc + item.qty * item.priceGel, 0),
      addItem,
      removeItem,
      updateQty,
      clearCart,
    }),
    [items, addItem, removeItem, updateQty, clearCart],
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
