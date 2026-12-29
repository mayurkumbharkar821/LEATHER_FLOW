"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Briefcase,
  Minus,
  Plus,
  Scale,
  Package,
  Building2,
  ShieldCheck,
  AlertCircle,
  Loader2,
  CheckCircle2,
  ShoppingBag,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { apiFetch, PriceQuote, Product } from "@/lib/api";
import { useCurrency } from "@/context/CurrencyContext";
import { useCart } from "@/context/CartContext";

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const QUICK_QTYS = [1, 10, 25, 50, 100];

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const productId = params?.id;
  const { currency, formatLocal } = useCurrency();
  const { addItem } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const [qty, setQty] = useState<number>(10);
  const [quote, setQuote] = useState<PriceQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState<boolean>(false);

  useEffect(() => {
    if (!productId) return;
    let active = true;
    async function loadProduct() {
      setLoading(true);
      setError(null);
      try {
        const data = await apiFetch<Product>(
          `/api/products/${productId}?currency=${currency}`
        );
        if (active) {
          setProduct(data);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load product."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProduct();
    return () => {
      active = false;
    };
  }, [productId, currency]);

  useEffect(() => {
    if (!productId || !product) return;
    let active = true;
    const timer = setTimeout(async () => {
      setQuoteLoading(true);
      try {
        const data = await apiFetch<PriceQuote>(
          `/api/products/${productId}/price-quote?qty=${qty}&currency=${currency}`
        );
        if (active) setQuote(data);
      } catch {
        // Keep last valid quote during transient issues
      } finally {
        if (active) setQuoteLoading(false);
      }
    }, 120);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [productId, product, qty, currency]);

  const updateQty = (value: number) => {
    const safe = Number.isFinite(value) ? Math.max(1, Math.min(5000, Math.floor(value))) : 1;
    setQty(safe);
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-clip bg-obsidian">
      <Navbar />
      <main className="relative flex-1 w-full">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-cognac-radial"
          aria-hidden="true"
        />

        <div className="relative mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 sm:py-12 lg:px-10">
          <Link
            href="/catalog"
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-stitched bg-charcoal/70 px-4 py-2 text-[13px] font-medium text-sand transition-colors hover:border-stitched-strong hover:text-bone"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Catalog
          </Link>

          {loading ? (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="luxury-card h-[440px] animate-pulse rounded-[24px] lg:col-span-6" />
              <div className="luxury-card h-[440px] animate-pulse rounded-[24px] lg:col-span-6" />
            </div>
          ) : error || !product ? (
            <div className="luxury-card flex flex-col items-center justify-center rounded-[24px] px-6 py-20 text-center">
              <AlertCircle className="h-10 w-10 text-red-300" />
              <h1 className="mt-4 font-serif text-[30px] text-bone">
                Product unavailable
              </h1>
              <p className="mt-2 text-[14px] text-sand">
                {error || "We could not find this export listing."}
              </p>
              <Link
                href="/catalog"
                className="mt-6 rounded-full bg-gradient-to-r from-cognac-light to-cognac px-6 py-2.5 text-[13.5px] font-semibold text-obsidian"
              >
                Return to Catalog
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
              {/* LEFT: Product Photography & Specifications */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: LUXURY_EASE }}
                className="flex flex-col gap-6 lg:col-span-6"
              >
                <div className="luxury-card relative aspect-[4/3] w-full overflow-hidden rounded-[24px] bg-gradient-to-br from-[#342115] via-[#19120E] to-[#0B0908]">
                  {product.image_url && !imgFailed ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.image_url}
                      alt={product.name}
                      onError={() => setImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center opacity-30">
                      <Briefcase className="h-24 w-24 text-cognac-light" />
                    </div>
                  )}
                  <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                    <span className="rounded-full border border-stitched bg-obsidian/80 px-3 py-1 font-mono text-[11px] text-cognac-light backdrop-blur-md">
                      HS {product.hs_code}
                    </span>
                    <span className="rounded-full border border-white/15 bg-obsidian/80 px-3 py-1 font-mono text-[11px] uppercase text-bone backdrop-blur-md">
                      {product.category}
                    </span>
                  </div>
                </div>

                {/* Spec Grid */}
                <div className="luxury-card grid grid-cols-2 gap-4 rounded-[22px] p-5 sm:grid-cols-4">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-sand-dim">
                      SKU
                    </p>
                    <p className="mt-1 font-mono text-[13px] font-semibold text-bone">
                      {product.sku}
                    </p>
                  </div>
                  <div>
                    <p className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-sand-dim">
                      <Scale className="h-3 w-3" /> Weight
                    </p>
                    <p className="mt-1 font-mono text-[13px] font-semibold text-bone tabular-nums">
                      {Number(product.weight_kg).toFixed(3)} kg
                    </p>
                  </div>
                  <div>
                    <p className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.12em] text-sand-dim">
                      <Package className="h-3 w-3" /> Stock
                    </p>
                    <p className="mt-1 font-mono text-[13px] font-semibold text-bone tabular-nums">
                      {product.stock_qty} pcs
                    </p>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-sand-dim">
                      MOQ
                    </p>
                    <p className="mt-1 font-mono text-[13px] font-semibold text-cognac-light tabular-nums">
                      {product.moq} pcs
                    </p>
                  </div>
                </div>

                {/* Seller Card */}
                <div className="luxury-card flex items-center gap-4 rounded-[20px] p-5">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-stitched bg-obsidian text-cognac-light">
                    <Building2 className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-sand-dim">
                      Verified Export Tannery
                    </p>
                    <p className="truncate text-[15px] font-semibold text-bone">
                      {product.seller_company_name || product.seller_name || "LeatherFlow Partner"}
                    </p>
                    <p className="font-mono text-[11px] text-cognac-light">
                      Origin: {product.seller_country || "IN"} · Craft QC Verified
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* RIGHT: Details & Live Bulk Pricing Calculator */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.08, ease: LUXURY_EASE }}
                className="flex flex-col gap-6 lg:col-span-6"
              >
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-cognac-light">
                    Direct Export Listing
                  </p>
                  <h1 className="mt-2 font-serif text-[34px] font-medium leading-[1.08] text-bone sm:text-[44px]">
                    {product.name}
                  </h1>
                  <p className="mt-3 text-[15px] leading-[1.7] text-sand">
                    {product.description ||
                      "Hand-finished full-grain leather export silhouette prepared with commercial invoice and HS-code classification."}
                  </p>
                </div>

                {/* Interactive Live Bulk Pricing Calculator */}
                <div className="luxury-card rounded-[24px] p-5 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-stitched">
                    <h2 className="font-serif text-[25px] font-medium text-bone">
                      Bulk Pricing Calculator
                    </h2>
                    {quoteLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin text-cognac-light" />
                    ) : quote ? (
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] ${
                          quote.order_type === "B2B"
                            ? "border-cognac-light/60 bg-cognac/20 text-cognac-light"
                            : "border-stitched bg-obsidian text-bone"
                        }`}
                      >
                        {quote.order_type} · {quote.applied_tier_label}
                      </span>
                    ) : null}
                  </div>

                  {/* Quantity Stepper & Quick Select Chips */}
                  <div className="mt-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-sand">
                        Order Quantity
                      </span>
                      <div className="inline-flex items-center rounded-full border border-stitched bg-obsidian/80 p-1">
                        <button
                          type="button"
                          onClick={() => updateQty(qty - 1)}
                          aria-label="Decrease quantity"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-sand transition-colors hover:bg-charcoal-elevated hover:text-bone"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <input
                          type="number"
                          min={1}
                          max={5000}
                          value={qty}
                          onChange={(e) => updateQty(Number(e.target.value))}
                          aria-label="Quantity input"
                          className="w-16 bg-transparent text-center font-mono text-[14px] font-semibold text-bone outline-none tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => updateQty(qty + 1)}
                          aria-label="Increase quantity"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full text-sand transition-colors hover:bg-charcoal-elevated hover:text-bone"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-5 gap-2">
                      {QUICK_QTYS.map((chip) => {
                        const active = qty === chip;
                        return (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => setQty(chip)}
                            className={`rounded-xl border py-2 font-mono text-[12px] font-medium transition-all ${
                              active
                                ? "border-cognac-light bg-cognac-light text-obsidian"
                                : "border-stitched bg-obsidian/65 text-sand hover:border-stitched-strong hover:text-bone"
                            }`}
                          >
                            {chip}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Live Calculated Summary Box */}
                  {quote && (
                    <div className="mt-6 rounded-2xl border border-stitched-strong bg-gradient-to-br from-cognac/15 via-obsidian/90 to-obsidian p-4 sm:p-5">
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-cognac-light">
                            Unit Price ({quote.currency_code})
                          </p>
                          <AnimatePresence mode="wait">
                            <motion.p
                              key={`u-${quote.currency_code}-${quote.unit_price_converted}`}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{ duration: 0.18 }}
                              className="mt-1 font-mono text-[28px] font-semibold leading-none text-bone tabular-nums"
                            >
                              {formatLocal(
                                quote.unit_price_converted,
                                quote.currency_code,
                                2
                              )}
                            </motion.p>
                          </AnimatePresence>
                          <p className="mt-1.5 font-mono text-[11px] text-sand-dim tabular-nums">
                            ${quote.unit_price_usd} USD / unit
                          </p>
                        </div>

                        <div className="sm:text-right">
                          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-sand">
                            Estimated Subtotal ({quote.quantity} pcs)
                          </p>
                          <AnimatePresence mode="wait">
                            <motion.p
                              key={`s-${quote.currency_code}-${quote.subtotal_converted}`}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{ duration: 0.18 }}
                              className="mt-1 font-mono text-[26px] font-semibold leading-none text-cognac-light tabular-nums"
                            >
                              {formatLocal(
                                quote.subtotal_converted,
                                quote.currency_code,
                                2
                              )}
                            </motion.p>
                          </AnimatePresence>
                          <p className="mt-1.5 font-mono text-[11px] text-emerald-300 tabular-nums">
                            {Number(quote.savings_percent_vs_base) > 0
                              ? `Save ${Number(quote.savings_percent_vs_base).toFixed(1)}% vs retail`
                              : "Standard retail tier"}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stitched pt-3 text-[11.5px]">
                        <span
                          className={`inline-flex items-center gap-1.5 ${
                            quote.meets_moq ? "text-emerald-300" : "text-amber-300"
                          }`}
                        >
                          {quote.meets_moq ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Meets MOQ ({quote.moq} pcs)
                            </>
                          ) : (
                            <>
                              <AlertCircle className="h-3.5 w-3.5" />
                              Below wholesale MOQ ({quote.moq} pcs) — sample rate applied
                            </>
                          )}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-[10.5px] text-sand-dim">
                          <ShieldCheck className="h-3.5 w-3.5 text-cognac-light" />
                          FX {Number(quote.fx_rate).toFixed(4)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => addItem(product, qty, true)}
                        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-cognac-light via-cognac to-cognac-muted px-6 py-3.5 text-[14px] font-semibold text-obsidian shadow-[0_12px_32px_-12px_rgba(224,169,109,0.75)] transition-all hover:brightness-105"
                      >
                        <ShoppingBag className="h-4 w-4" />
                        Add {qty} {qty === 1 ? "Unit" : "Units"} to Export Cart
                      </button>
                    </div>
                  )}

                  {/* Pricing Tiers Table with Active Highlight */}
                  {product.pricing_tiers.length > 0 && (
                    <div className="mt-6">
                      <p className="mb-2.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-sand">
                        Volume Pricing Tiers
                      </p>
                      <div className="overflow-x-auto rounded-2xl border border-stitched">
                        <table className="w-full text-left text-[13px]">
                          <thead>
                            <tr className="border-b border-stitched bg-obsidian/80 font-mono text-[10px] uppercase tracking-[0.12em] text-sand-dim">
                              <th className="px-4 py-2.5">Tier</th>
                              <th className="px-4 py-2.5">Quantity</th>
                              <th className="px-4 py-2.5 text-right">
                                Price ({currency})
                              </th>
                              <th className="px-4 py-2.5 text-right hidden sm:table-cell">
                                USD
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {product.pricing_tiers.map((tier) => {
                              const isActive =
                                qty >= tier.min_qty &&
                                (tier.max_qty === null || qty <= tier.max_qty);
                              return (
                                <tr
                                  key={tier.id}
                                  onClick={() => setQty(tier.min_qty)}
                                  className={`cursor-pointer border-b border-[rgba(212,163,115,0.08)] last:border-b-0 transition-colors ${
                                    isActive
                                      ? "bg-cognac/[0.16] text-bone"
                                      : "bg-charcoal/50 text-sand hover:bg-charcoal-elevated/70"
                                  }`}
                                >
                                  <td className="px-4 py-3 font-medium">
                                    <span className="inline-flex items-center gap-2">
                                      {isActive && (
                                        <span className="h-1.5 w-1.5 rounded-full bg-cognac-light" />
                                      )}
                                      {tier.tier_label}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 font-mono text-[12px] tabular-nums">
                                    {tier.max_qty !== null
                                      ? `${tier.min_qty}–${tier.max_qty}`
                                      : `${tier.min_qty}+`}
                                  </td>
                                  <td className="px-4 py-3 text-right font-mono font-semibold text-bone tabular-nums">
                                    {formatLocal(
                                      tier.unit_price_converted ??
                                        tier.unit_price_usd,
                                      currency,
                                      2
                                    )}
                                  </td>
                                  <td className="hidden px-4 py-3 text-right font-mono text-[12px] text-sand-dim tabular-nums sm:table-cell">
                                    ${tier.unit_price_usd}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
