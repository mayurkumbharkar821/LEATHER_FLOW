"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Package,
  Plane,
  ShieldCheck,
  AlertCircle,
  Briefcase,
  Scale,
  Trash2,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCart } from "@/context/CartContext";
import { useCurrency } from "@/context/CurrencyContext";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, ApiError, OrderPreview, OrderRecord } from "@/lib/api";
import { CurrencyCode } from "@/lib/tradeData";

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const COUNTRIES = [
  { code: "US", name: "United States" },
  { code: "DE", name: "Germany (EU)" },
  { code: "GB", name: "United Kingdom" },
  { code: "AE", name: "United Arab Emirates" },
  { code: "AU", name: "Australia" },
  { code: "CA", name: "Canada" },
  { code: "JP", name: "Japan" },
  { code: "IN", name: "India" },
];

const CARRIERS = [
  "DHL Express",
  "FedEx International",
  "Aramex",
  "UPS Worldwide",
];

const CURRENCY_CHOICES: CurrencyCode[] = ["USD", "EUR", "GBP", "AED", "INR"];

export default function CheckoutPage() {
  const { items, removeItem, clearCart } = useCart();
  const { currency, setCurrency, formatLocal } = useCurrency();
  const { user, token } = useAuth();

  const [destinationCountry, setDestinationCountry] = useState("US");
  const [carrier, setCarrier] = useState(CARRIERS[0]);
  const [preview, setPreview] = useState<OrderPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [placing, setPlacing] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (user?.country_code) {
      const cc = user.country_code.trim().toUpperCase();
      if (COUNTRIES.some((c) => c.code === cc)) setDestinationCountry(cc);
    }
  }, [user?.country_code]);

  useEffect(() => {
    if (items.length === 0 || confirmedOrder) {
      setPreview(null);
      return;
    }
    let active = true;
    const timer = setTimeout(async () => {
      setPreviewLoading(true);
      setPreviewError(null);
      try {
        const data = await apiFetch<OrderPreview>("/api/orders/preview", {
          method: "POST",
          body: JSON.stringify({
            items: items.map((i) => ({
              product_id: i.product_id,
              quantity: i.quantity,
            })),
            destination_country: destinationCountry,
            currency_code: currency,
            carrier,
          }),
        });
        if (active) setPreview(data);
      } catch (err) {
        if (active) {
          setPreviewError(
            err instanceof ApiError
              ? err.message
              : "Could not calculate landed cost preview."
          );
        }
      } finally {
        if (active) setPreviewLoading(false);
      }
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [items, destinationCountry, currency, carrier, confirmedOrder]);

  const handlePlaceOrder = async () => {
    if (!token || items.length === 0) return;
    setOrderError(null);
    setPlacing(true);
    try {
      const created = await apiFetch<OrderRecord>("/api/orders", {
        method: "POST",
        token,
        body: JSON.stringify({
          items: items.map((i) => ({
            product_id: i.product_id,
            quantity: i.quantity,
          })),
          destination_country: destinationCountry,
          currency_code: currency,
          carrier,
        }),
      });
      setConfirmedOrder(created);
      clearCart();
    } catch (err) {
      setOrderError(
        err instanceof ApiError
          ? err.message
          : "Unable to place order. Please review your cart and try again."
      );
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-clip bg-obsidian">
      <Navbar />
      <main className="relative flex-1 w-full">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[380px] bg-cognac-radial"
          aria-hidden="true"
        />

        <div className="relative mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 sm:py-12 lg:px-10">
          <Link
            href="/catalog"
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-stitched bg-charcoal/70 px-4 py-2 text-[13px] font-medium text-sand transition-colors hover:border-stitched-strong hover:text-bone"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Continue Sourcing
          </Link>

          {confirmedOrder ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.55, ease: LUXURY_EASE }}
              className="luxury-card mx-auto max-w-[680px] rounded-[28px] p-7 text-center sm:p-11"
            >
              <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
                <CheckCircle2 className="h-7 w-7" />
              </span>
              <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.2em] text-cognac-light">
                Export Order Confirmed
              </p>
              <h1 className="mt-2 font-serif text-[36px] text-bone sm:text-[44px]">
                Order #{confirmedOrder.id.slice(0, 8).toUpperCase()}
              </h1>
              <p className="mx-auto mt-2 max-w-[460px] text-[14.5px] leading-[1.65] text-sand">
                Stock has been atomically reserved and your shipment dossier is
                initialized for{" "}
                <span className="font-mono text-bone">
                  {confirmedOrder.destination_country}
                </span>{" "}
                via{" "}
                <span className="text-cognac-light">
                  {confirmedOrder.shipments[0]?.carrier || carrier}
                </span>
                .
              </p>

              <div className="mt-7 grid grid-cols-1 gap-3 rounded-2xl border border-stitched bg-obsidian/70 p-4 text-left sm:grid-cols-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-sand-dim">
                    Order Type
                  </p>
                  <p className="mt-1 font-mono text-[14px] font-semibold text-cognac-light">
                    {confirmedOrder.order_type}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-sand-dim">
                    Landed Total
                  </p>
                  <p className="mt-1 font-mono text-[14px] font-semibold text-bone tabular-nums">
                    {formatLocal(
                      confirmedOrder.total_buyer_currency,
                      confirmedOrder.currency_code,
                      2
                    )}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-sand-dim">
                    Customs Status
                  </p>
                  <p className="mt-1 font-mono text-[12px] text-amber-300">
                    Awaiting Clearance
                  </p>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Link
                  href="/orders"
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-cognac-light to-cognac px-6 py-3 text-[14px] font-semibold text-obsidian"
                >
                  Track in Orders
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/catalog"
                  className="rounded-full border border-stitched px-6 py-3 text-[14px] font-medium text-bone hover:border-stitched-strong"
                >
                  Back to Catalog
                </Link>
              </div>
            </motion.div>
          ) : items.length === 0 ? (
            <div className="luxury-card mx-auto flex max-w-[580px] flex-col items-center rounded-[26px] px-6 py-20 text-center">
              <Briefcase className="h-10 w-10 text-cognac-light/70" />
              <h1 className="mt-4 font-serif text-[32px] text-bone">
                Your export cart is empty
              </h1>
              <p className="mt-2 text-[14px] text-sand">
                Add leather goods to calculate landed freight, duties, and place
                an export order.
              </p>
              <Link
                href="/catalog"
                className="mt-6 rounded-full bg-gradient-to-r from-cognac-light to-cognac px-6 py-2.5 text-[13.5px] font-semibold text-obsidian"
              >
                Explore Catalog
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* LEFT: Shipping & Line Items */}
              <div className="flex flex-col gap-6 lg:col-span-7">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cognac-light">
                    Cross-Border Checkout
                  </p>
                  <h1 className="mt-2 font-serif text-[36px] font-medium leading-[1.08] text-bone sm:text-[46px]">
                    Finalize your export order.
                  </h1>
                </div>

                {/* Corridor, Currency & Carrier */}
                <div className="luxury-card rounded-[24px] p-5 sm:p-6">
                  <h2 className="font-serif text-[23px] text-bone">
                    Shipping & Settlement Details
                  </h2>
                  <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-sand">
                        Destination
                      </label>
                      <select
                        value={destinationCountry}
                        onChange={(e) => setDestinationCountry(e.target.value)}
                        className="w-full rounded-xl border border-stitched bg-obsidian/90 px-3.5 py-2.5 text-[13.5px] text-bone outline-none focus:border-cognac-light"
                      >
                        {COUNTRIES.map((c) => (
                          <option
                            key={c.code}
                            value={c.code}
                            className="bg-charcoal"
                          >
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-sand">
                        Currency
                      </label>
                      <select
                        value={currency}
                        onChange={(e) =>
                          setCurrency(e.target.value as CurrencyCode)
                        }
                        className="w-full rounded-xl border border-stitched bg-obsidian/90 px-3.5 py-2.5 font-mono text-[13.5px] text-bone outline-none focus:border-cognac-light"
                      >
                        {CURRENCY_CHOICES.map((cur) => (
                          <option
                            key={cur}
                            value={cur}
                            className="bg-charcoal"
                          >
                            {cur}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.14em] text-sand">
                        Carrier
                      </label>
                      <select
                        value={carrier}
                        onChange={(e) => setCarrier(e.target.value)}
                        className="w-full rounded-xl border border-stitched bg-obsidian/90 px-3.5 py-2.5 text-[13.5px] text-bone outline-none focus:border-cognac-light"
                      >
                        {CARRIERS.map((c) => (
                          <option key={c} value={c} className="bg-charcoal">
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Items List */}
                <div className="luxury-card rounded-[24px] p-5 sm:p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-serif text-[23px] text-bone">
                      Order Line Items
                    </h2>
                    <span className="font-mono text-[11px] text-sand-dim tabular-nums">
                      {items.length} SKUs
                    </span>
                  </div>

                  <div className="space-y-3">
                    {(preview?.items ?? []).map((item) => (
                      <div
                        key={item.product_id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stitched bg-obsidian/70 p-3.5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-stitched bg-charcoal">
                            {item.image_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={item.image_url}
                                alt={item.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-cognac-light/50">
                                <Briefcase className="h-5 w-5" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-[14px] font-medium text-bone">
                              {item.name}
                            </p>
                            <p className="font-mono text-[10.5px] text-sand-dim">
                              {item.sku} · HS {item.hs_code} ·{" "}
                              {item.applied_tier_label}
                            </p>
                            <p className="font-mono text-[11px] text-sand">
                              {item.quantity} ×{" "}
                              {formatLocal(
                                item.unit_price_buyer_currency,
                                currency,
                                2
                              )}{" "}
                              ({item.line_weight_kg} kg)
                            </p>
                            {!item.in_stock && (
                              <p className="mt-0.5 text-[11px] text-red-300">
                                Only {item.stock_qty} available in stock
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="font-mono text-[14px] font-semibold text-bone tabular-nums">
                            {formatLocal(
                              item.line_total_buyer_currency,
                              currency,
                              2
                            )}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeItem(item.product_id)}
                            aria-label={`Remove ${item.name}`}
                            className="text-sand-dim hover:text-red-300"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* RIGHT: Sticky Landed Cost Summary */}
              <div className="lg:col-span-5">
                <div className="luxury-card sticky top-24 rounded-[24px] p-5 sm:p-7">
                  <div className="flex items-center justify-between border-b border-stitched pb-4">
                    <h2 className="font-serif text-[25px] text-bone">
                      Landed Cost Summary
                    </h2>
                    {previewLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin text-cognac-light" />
                    ) : preview ? (
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] ${
                          preview.order_type === "B2B"
                            ? "border-cognac-light/60 bg-cognac/20 text-cognac-light"
                            : "border-stitched bg-obsidian text-bone"
                        }`}
                      >
                        {preview.order_type} Order
                      </span>
                    ) : null}
                  </div>

                  {previewError && (
                    <div
                      role="alert"
                      className="mt-4 flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-950/35 px-3.5 py-2.5 text-[12.5px] text-red-200"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{previewError}</span>
                    </div>
                  )}

                  {preview && (
                    <>
                      <div className="mt-5 space-y-3 text-[13.5px]">
                        <div className="flex items-center justify-between text-sand">
                          <span className="inline-flex items-center gap-2">
                            <Package className="h-3.5 w-3.5 text-cognac-light" />
                            Product Subtotal ({preview.total_quantity} units)
                          </span>
                          <span className="font-mono text-bone tabular-nums">
                            {formatLocal(
                              preview.subtotal_buyer_currency,
                              currency,
                              2
                            )}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-sand">
                          <span className="inline-flex items-center gap-2">
                            <Plane className="h-3.5 w-3.5 text-cognac-light" />
                            Freight ({preview.total_weight_kg} kg ·{" "}
                            {destinationCountry})
                          </span>
                          <span className="font-mono text-bone tabular-nums">
                            {formatLocal(
                              preview.estimated_freight_buyer_currency,
                              currency,
                              2
                            )}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-sand">
                          <span className="inline-flex items-center gap-2">
                            <ShieldCheck className="h-3.5 w-3.5 text-cognac-light" />
                            Estimated Customs Duty
                          </span>
                          <span className="font-mono text-bone tabular-nums">
                            {formatLocal(
                              preview.estimated_duty_buyer_currency,
                              currency,
                              2
                            )}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-sand-dim text-[12px]">
                          <span className="inline-flex items-center gap-2">
                            <Scale className="h-3.5 w-3.5" />
                            Locked FX Rate
                          </span>
                          <span className="font-mono tabular-nums">
                            1 USD = {Number(preview.applied_fx_rate).toFixed(4)}{" "}
                            {currency}
                          </span>
                        </div>
                      </div>

                      <div className="mt-5 rounded-2xl border border-stitched-strong bg-gradient-to-br from-cognac/15 via-obsidian/90 to-obsidian p-4">
                        <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-cognac-light">
                          Total Landed Cost ({currency})
                        </p>
                        <AnimatePresence mode="wait">
                          <motion.p
                            key={`${currency}-${preview.total_buyer_currency}`}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.2 }}
                            className="mt-1 font-mono text-[30px] font-semibold leading-none text-bone tabular-nums"
                          >
                            {formatLocal(
                              preview.total_buyer_currency,
                              currency,
                              2
                            )}
                          </motion.p>
                        </AnimatePresence>
                        <p className="mt-1.5 font-mono text-[11.5px] text-sand-dim tabular-nums">
                          ${preview.total_landed_cost_usd} USD total
                        </p>
                      </div>
                    </>
                  )}

                  {orderError && (
                    <div
                      role="alert"
                      className="mt-4 flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-950/35 px-3.5 py-2.5 text-[12.5px] text-red-200"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{orderError}</span>
                    </div>
                  )}

                  {!user ? (
                    <div className="mt-6 space-y-2.5">
                      <Link
                        href="/login"
                        className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-cognac-light to-cognac px-6 py-3.5 text-[14px] font-semibold text-obsidian"
                      >
                        Sign In to Place Order
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      <p className="text-center text-[11.5px] text-sand-dim">
                        Your export cart stays saved while you sign in.
                      </p>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={placing || previewLoading || !preview}
                      onClick={handlePlaceOrder}
                      className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-cognac-light via-cognac to-cognac-muted px-6 py-3.5 text-[14.5px] font-semibold text-obsidian shadow-[0_14px_36px_-14px_rgba(224,169,109,0.75)] transition-all hover:brightness-105 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {placing ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Reserving Stock & Placing Order...
                        </>
                      ) : (
                        <>
                          Confirm & Place Export Order
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
