"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Product } from "@/lib/api";

const CART_STORAGE_KEY = "leatherflow_cart_v1";

export interface CartItem {
  product_id: string;
  sku: string;
  name: string;
  hs_code: string;
  image_url: string | null;
  weight_kg: number;
  base_price_usd: number;
  moq: number;
  stock_qty: number;
  quantity: number;
  pricing_tiers: {
    tier_label: string;
    min_qty: number;
    max_qty: number | null;
    unit_price_usd: number;
  }[];
}

interface CartContextValue {
  items: CartItem[];
  itemCount: number;
  totalUnits: number;
  estimatedSubtotalUsd: number;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: Product, qty?: number, openDrawer?: boolean) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function resolveCartUnitPriceUsd(item: CartItem): {
  price: number;
  tierLabel: string;
} {
  const ordered = [...(item.pricing_tiers || [])].sort(
    (a, b) => b.min_qty - a.min_qty
  );
  const exact = ordered.find(
    (t) =>
      item.quantity >= t.min_qty &&
      (t.max_qty === null || item.quantity <= t.max_qty)
  );
  if (exact) return { price: exact.unit_price_usd, tierLabel: exact.tier_label };
  const fallback = ordered.find((t) => item.quantity >= t.min_qty);
  if (fallback) {
    return { price: fallback.unit_price_usd, tierLabel: fallback.tier_label };
  }
  return { price: item.base_price_usd, tierLabel: "Base Price" };
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    try {
      const saved =
        typeof window !== "undefined"
          ? window.localStorage.getItem(CART_STORAGE_KEY)
          : null;
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // Ignore malformed storage
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota issues
    }
  }, [items, hydrated]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const addItem = useCallback(
    (product: Product, qty = 1, openDrawer = true) => {
      const safeQty = Math.max(1, Math.floor(qty));
      setItems((prev) => {
        const existing = prev.find((i) => i.product_id === product.id);
        if (existing) {
          return prev.map((i) =>
            i.product_id === product.id
              ? {
                  ...i,
                  quantity: Math.min(
                    Math.max(product.stock_qty, 1),
                    i.quantity + safeQty
                  ),
                }
              : i
          );
        }
        return [
          ...prev,
          {
            product_id: product.id,
            sku: product.sku,
            name: product.name,
            hs_code: product.hs_code,
            image_url: product.image_url,
            weight_kg: Number(product.weight_kg),
            base_price_usd: Number(product.base_price_usd),
            moq: product.moq,
            stock_qty: product.stock_qty,
            quantity: safeQty,
            pricing_tiers: (product.pricing_tiers || []).map((t) => ({
              tier_label: t.tier_label,
              min_qty: t.min_qty,
              max_qty: t.max_qty,
              unit_price_usd: Number(t.unit_price_usd),
            })),
          },
        ];
      });
      if (openDrawer) setIsOpen(true);
    },
    []
  );

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    const safe = Math.max(1, Math.min(5000, Math.floor(quantity || 1)));
    setItems((prev) =>
      prev.map((i) =>
        i.product_id === productId ? { ...i, quantity: safe } : i
      )
    );
  }, []);

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.product_id !== productId));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const { totalUnits, estimatedSubtotalUsd } = useMemo(() => {
    let units = 0;
    let total = 0;
    for (const item of items) {
      units += item.quantity;
      total += resolveCartUnitPriceUsd(item).price * item.quantity;
    }
    return { totalUnits: units, estimatedSubtotalUsd: total };
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount: items.length,
        totalUnits,
        estimatedSubtotalUsd,
        isOpen,
        openCart,
        closeCart,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
