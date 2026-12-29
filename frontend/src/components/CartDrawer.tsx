"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  Briefcase,
} from "lucide-react";
import { resolveCartUnitPriceUsd, useCart } from "@/context/CartContext";
import { useCurrency } from "@/context/CurrencyContext";

export default function CartDrawer() {
  const {
    items,
    totalUnits,
    estimatedSubtotalUsd,
    isOpen,
    closeCart,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { currency, formatConverted } = useCurrency();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    if (isOpen) {
      window.addEventListener("keydown", onKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen, closeCart]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="cart-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={closeCart}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
            aria-hidden="true"
          />

          <motion.aside
            key="cart-panel"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-[420px] flex-col border-l border-stitched bg-charcoal shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Export cart"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-stitched px-5 py-5 sm:px-6">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-stitched bg-obsidian text-cognac-light">
                  <ShoppingBag className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-serif text-[23px] leading-none text-bone">
                    Export Cart
                  </h2>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-sand-dim tabular-nums">
                    {totalUnits} total units · {currency}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeCart}
                aria-label="Close export cart"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-stitched text-sand transition-colors hover:border-stitched-strong hover:text-bone"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
              {items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                  <Briefcase className="h-10 w-10 text-cognac-light/55" />
                  <p className="mt-4 font-serif text-[25px] text-bone">
                    Your export cart is empty
                  </p>
                  <p className="mt-1.5 max-w-[260px] text-[13.5px] text-sand">
                    Add leather goods from the catalog to unlock live bulk tiers
                    and landed-cost checkout.
                  </p>
                  <Link
                    href="/catalog"
                    onClick={closeCart}
                    className="mt-6 rounded-full border border-stitched-strong px-5 py-2.5 text-[13px] font-medium text-cognac-light transition-colors hover:bg-cognac/15"
                  >
                    Browse Catalog
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  <AnimatePresence initial={false}>
                    {items.map((item) => {
                      const resolved = resolveCartUnitPriceUsd(item);
                      const lineUsd = resolved.price * item.quantity;
                      return (
                        <motion.div
                          key={item.product_id}
                          layout
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: 30 }}
                          className="rounded-2xl border border-stitched bg-obsidian/70 p-3.5"
                        >
                          <div className="flex gap-3">
                            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-stitched bg-charcoal">
                              {item.image_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={item.image_url}
                                  alt={item.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-cognac-light/50">
                                  <Briefcase className="h-6 w-6" />
                                </div>
                              )}
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <Link
                                  href={`/catalog/${item.product_id}`}
                                  onClick={closeCart}
                                  className="truncate text-[14px] font-medium text-bone hover:text-cognac-light"
                                >
                                  {item.name}
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => removeItem(item.product_id)}
                                  aria-label={`Remove ${item.name}`}
                                  className="text-sand-dim transition-colors hover:text-red-300"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                              <p className="mt-0.5 font-mono text-[10px] text-sand-dim">
                                {item.sku} · HS {item.hs_code}
                              </p>
                              <div className="mt-1.5 flex items-center justify-between gap-2">
                                <span className="rounded bg-cognac/15 px-1.5 py-0.5 font-mono text-[9.5px] text-cognac-light">
                                  {resolved.tierLabel}
                                </span>
                                <span className="font-mono text-[12.5px] font-semibold text-bone tabular-nums">
                                  {formatConverted(lineUsd, 2)}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Quantity Controls & Quick Bulk Jump */}
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[rgba(212,163,115,0.1)] pt-2.5">
                            <div className="inline-flex items-center rounded-full border border-stitched bg-charcoal p-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(
                                    item.product_id,
                                    item.quantity - 1
                                  )
                                }
                                aria-label="Decrease quantity"
                                className="inline-flex h-6 w-6 items-center justify-center rounded-full text-sand hover:text-bone"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="w-9 text-center font-mono text-[12px] text-bone tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(
                                    item.product_id,
                                    item.quantity + 1
                                  )
                                }
                                aria-label="Increase quantity"
                                className="inline-flex h-6 w-6 items-center justify-center rounded-full text-sand hover:text-bone"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>

                            <div className="flex items-center gap-1">
                              {[10, 50].map((bulkQty) => (
                                <button
                                  key={bulkQty}
                                  type="button"
                                  onClick={() =>
                                    updateQuantity(item.product_id, bulkQty)
                                  }
                                  className={`rounded-md border px-2 py-0.5 font-mono text-[10px] transition-colors ${
                                    item.quantity === bulkQty
                                      ? "border-cognac-light bg-cognac-light text-obsidian"
                                      : "border-stitched text-sand-dim hover:text-bone"
                                  }`}
                                >
                                  {bulkQty}
                                </button>
                              ))}
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </div>

            {/* Footer */}
            {items.length > 0 && (
              <div className="border-t border-stitched bg-obsidian/80 px-5 py-5 sm:px-6">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-sand">
                    Est. Product Subtotal
                  </span>
                  <span className="font-mono text-[22px] font-semibold text-bone tabular-nums">
                    {formatConverted(estimatedSubtotalUsd, 2)}
                  </span>
                </div>
                <p className="mt-1 text-[11.5px] text-sand-dim">
                  Freight, CIF customs duty & exact tier pricing confirmed at
                  checkout.
                </p>

                <Link
                  href="/checkout"
                  onClick={closeCart}
                  className="group mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-cognac-light via-cognac to-cognac-muted px-6 py-3.5 text-[14px] font-semibold text-obsidian shadow-[0_12px_32px_-12px_rgba(224,169,109,0.75)] transition-all hover:brightness-105"
                >
                  Proceed to Export Checkout
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
                <button
                  type="button"
                  onClick={clearCart}
                  className="mt-2.5 w-full text-center font-mono text-[10.5px] uppercase tracking-[0.12em] text-sand-dim transition-colors hover:text-bone"
                >
                  Clear Cart
                </button>
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
