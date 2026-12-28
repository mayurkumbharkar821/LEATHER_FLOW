"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Plane,
  ShieldCheck,
  Scale,
  Package,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import {
  DESTINATIONS,
  DestinationCountry,
  WEEKENDER_PRODUCT,
  formatMoney,
} from "@/lib/tradeData";
import { useCurrency } from "./CurrencyContext";

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function HeroSection() {
  const { currency } = useCurrency();
  const [selectedQty, setSelectedQty] = useState<number>(15);
  const [destination, setDestination] = useState<DestinationCountry>(
    DESTINATIONS[0]
  );

  const activeTier = useMemo(() => {
    const matched = WEEKENDER_PRODUCT.tiers.find(
      (tier) =>
        selectedQty >= tier.minQty &&
        (tier.maxQty === null || selectedQty <= tier.maxQty)
    );
    return matched ?? WEEKENDER_PRODUCT.tiers[0];
  }, [selectedQty]);

  const quote = useMemo(() => {
    const productSubtotalUsd = selectedQty * activeTier.unitPriceUsd;
    const totalWeightKg = selectedQty * WEEKENDER_PRODUCT.unitWeightKg;
    const volumeFreightDiscount =
      selectedQty >= 50 ? 0.78 : selectedQty >= 10 ? 0.89 : 1;
    const freightUsd =
      totalWeightKg * destination.freightPerKgUsd * volumeFreightDiscount;
    const dutyUsd = (productSubtotalUsd + freightUsd) * destination.dutyRate;
    const totalLandedUsd = productSubtotalUsd + freightUsd + dutyUsd;
    const perUnitLandedUsd = totalLandedUsd / selectedQty;

    return {
      productSubtotalUsd,
      totalWeightKg,
      freightUsd,
      dutyUsd,
      totalLandedUsd,
      perUnitLandedUsd,
    };
  }, [selectedQty, activeTier, destination]);

  return (
    <section
      id="top"
      className="relative w-full overflow-hidden bg-obsidian pt-8 pb-16 sm:pt-12 sm:pb-20 lg:pt-16 lg:pb-28"
    >
      <div
        className="pointer-events-none absolute inset-0 bg-cognac-radial"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-cognac-side"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -top-32 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-cognac/10 blur-[120px]"
        aria-hidden="true"
      />

      <div className="relative mx-auto grid w-full max-w-[1440px] grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-10 xl:gap-14">
        <div className="flex flex-col items-start lg:col-span-6">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: LUXURY_EASE }}
            className="mb-6 inline-flex items-center gap-2.5 rounded-full border border-stitched bg-charcoal/80 px-3.5 py-1.5 backdrop-blur-md"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cognac-light opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-cognac-light" />
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-cognac-light">
              Direct Tannery-to-Global Export
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.72, delay: 0.08, ease: LUXURY_EASE }}
            className="font-serif text-[40px] font-medium leading-[1.03] tracking-[-0.015em] text-bone sm:text-[56px] lg:text-[62px] xl:text-[72px]"
          >
            Heritage leather, crafted for{" "}
            <span className="italic text-transparent bg-clip-text bg-gradient-to-r from-[#F0C692] via-cognac-light to-cognac">
              borderless trade.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.68, delay: 0.16, ease: LUXURY_EASE }}
            className="mt-6 max-w-[540px] text-[15px] leading-[1.7] text-sand sm:text-[16.5px]"
          >
            Source certified full-grain bags, outerwear, wallets, and belts
            directly from heritage tanneries. Compare tiered MOQ pricing, lock
            transparent customs duties, and settle seamlessly across major
            export currencies.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.24, ease: LUXURY_EASE }}
            className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center sm:gap-4"
          >
            <a
              href="#quote-preview"
              className="group relative inline-flex items-center justify-center gap-2.5 overflow-hidden rounded-full bg-gradient-to-r from-cognac-light via-cognac to-cognac-muted px-7 py-3.5 text-[14.5px] font-semibold text-obsidian shadow-[0_14px_40px_-14px_rgba(224,169,109,0.7)] transition-all duration-300 hover:shadow-[0_18px_46px_-12px_rgba(224,169,109,0.9)] hover:brightness-105"
            >
              <span>Calculate Landed Cost</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </a>

            <Link
              href="/catalog"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-stitched bg-charcoal/70 px-7 py-3.5 text-[14.5px] font-medium text-bone transition-all duration-300 hover:border-stitched-strong hover:bg-charcoal-elevated"
            >
              Explore Catalog
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.34, ease: LUXURY_EASE }}
            className="mt-10 grid w-full max-w-[520px] grid-cols-3 gap-4 border-t border-stitched pt-6 sm:gap-6"
          >
            <div>
              <p className="font-serif text-[26px] font-semibold leading-none text-bone sm:text-[30px] tabular-nums">
                42+
              </p>
              <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-sand-dim">
                Export Lanes
              </p>
            </div>
            <div>
              <p className="font-serif text-[26px] font-semibold leading-none text-bone sm:text-[30px]">
                HS 4202
              </p>
              <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-sand-dim">
                Duty Indexed
              </p>
            </div>
            <div>
              <p className="font-serif text-[26px] font-semibold leading-none text-bone sm:text-[30px] tabular-nums">
                5
              </p>
              <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-sand-dim">
                FX Currencies
              </p>
            </div>
          </motion.div>
        </div>

        <motion.div
          id="quote-preview"
          initial={{ opacity: 0, y: 26, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.14, ease: LUXURY_EASE }}
          className="relative w-full scroll-mt-24 lg:col-span-6"
        >
          <div
            className="pointer-events-none absolute -inset-1 rounded-[26px] bg-gradient-to-br from-cognac/25 via-transparent to-cognac-muted/20 blur-xl opacity-70"
            aria-hidden="true"
          />

          <div className="luxury-card relative overflow-hidden rounded-[22px] p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3 pb-5 border-b border-stitched">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md border border-stitched bg-obsidian/70 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-cognac-light">
                    <Sparkles className="h-2.5 w-2.5" />
                    Live Quote Preview
                  </span>
                  <span className="font-mono text-[11px] text-sand-dim">
                    {WEEKENDER_PRODUCT.sku}
                  </span>
                </div>
                <h2 className="mt-2 font-serif text-[24px] font-medium leading-tight text-bone sm:text-[27px]">
                  {WEEKENDER_PRODUCT.name}
                </h2>
                <p className="mt-1 text-[12.5px] text-sand">
                  {WEEKENDER_PRODUCT.hideGrade} · {WEEKENDER_PRODUCT.origin}
                </p>
              </div>

              <div className="flex flex-col items-start sm:items-end gap-1">
                <span className="rounded-full border border-stitched bg-charcoal-elevated px-2.5 py-1 font-mono text-[11px] text-bone">
                  HS {WEEKENDER_PRODUCT.hsCode}
                </span>
                <span className="font-mono text-[11px] text-sand-dim tabular-nums">
                  {WEEKENDER_PRODUCT.unitWeightKg.toFixed(2)} kg / unit
                </span>
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-sand">
                  Destination Corridor
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-cognac-light">
                  <Plane className="h-3 w-3" />
                  {destination.hub} · {destination.transitDays}
                </span>
              </div>
              <div
                className="grid grid-cols-4 gap-1.5 rounded-xl border border-stitched bg-obsidian/70 p-1"
                role="group"
                aria-label="Destination country"
              >
                {DESTINATIONS.map((country) => {
                  const isActive = destination.code === country.code;
                  return (
                    <button
                      key={country.code}
                      type="button"
                      onClick={() => setDestination(country)}
                      className={`relative rounded-lg py-2 text-center transition-colors duration-200 ${
                        isActive ? "text-obsidian" : "text-sand hover:text-bone"
                      }`}
                      aria-pressed={isActive}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="hero-country-pill"
                          transition={{
                            type: "spring",
                            stiffness: 440,
                            damping: 32,
                          }}
                          className="absolute inset-0 rounded-lg bg-gradient-to-r from-cognac-light to-cognac"
                        />
                      )}
                      <span className="relative z-10 flex flex-col items-center leading-tight">
                        <span className="font-mono text-[12px] font-semibold">
                          {country.code}
                        </span>
                        <span
                          className={`text-[10px] mt-0.5 hidden sm:block ${
                            isActive ? "text-obsidian/80" : "text-sand-dim"
                          }`}
                        >
                          {(country.dutyRate * 100).toFixed(1)}% duty
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-sand">
                  Order Quantity & Tier Break
                </span>
                <span className="font-mono text-[12px] font-medium text-bone tabular-nums">
                  {selectedQty} units ·{" "}
                  <span className="text-cognac-light">
                    {activeTier.orderType}
                  </span>
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {WEEKENDER_PRODUCT.tiers.map((tier) => {
                  const isActive = activeTier.id === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setSelectedQty(tier.qty)}
                      className={`group relative flex flex-col items-start rounded-xl border p-2.5 sm:p-3 text-left transition-all duration-200 ${
                        isActive
                          ? "border-cognac-light bg-cognac/[0.12] shadow-[0_0_24px_-12px_rgba(224,169,109,0.65)]"
                          : "border-stitched bg-obsidian/55 hover:border-stitched-strong hover:bg-charcoal-elevated/70"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-sand">
                          {tier.range}
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold ${
                            isActive
                              ? "bg-cognac-light text-obsidian"
                              : "bg-charcoal-elevated text-cognac-light"
                          }`}
                        >
                          {tier.savingsLabel}
                        </span>
                      </div>
                      <p className="mt-1.5 font-mono text-[14px] sm:text-[15px] font-semibold text-bone tabular-nums">
                        {formatMoney(tier.unitPriceUsd, currency, 0)}
                        <span className="text-[10px] font-normal text-sand-dim">
                          /ea
                        </span>
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-sand-dim truncate w-full">
                        {tier.label}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="mt-3.5 px-0.5">
                <input
                  type="range"
                  min={1}
                  max={80}
                  value={selectedQty}
                  onChange={(e) => setSelectedQty(Number(e.target.value))}
                  aria-label="Adjust order quantity"
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-charcoal-elevated accent-[#E0A96D]"
                />
                <div className="mt-1 flex justify-between font-mono text-[10px] text-sand-dim tabular-nums">
                  <span>1</span>
                  <span>15</span>
                  <span>35</span>
                  <span>60</span>
                  <span>80 pcs</span>
                </div>
              </div>
            </div>

            <div className="stitch-divider my-5" />

            <div className="space-y-2.5 text-[13px]">
              <div className="flex items-center justify-between gap-2 text-sand">
                <span className="inline-flex items-center gap-2">
                  <Package className="h-3.5 w-3.5 text-cognac-light/80" />
                  Product Subtotal ({selectedQty} ×{" "}
                  {formatMoney(activeTier.unitPriceUsd, currency, 0)})
                </span>
                <AnimatePresence mode="wait">
                  <motion.span
                    key={`sub-${currency}-${selectedQty}-${activeTier.id}`}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="font-mono text-bone tabular-nums"
                  >
                    {formatMoney(quote.productSubtotalUsd, currency, 0)}
                  </motion.span>
                </AnimatePresence>
              </div>

              <div className="flex items-center justify-between gap-2 text-sand">
                <span className="inline-flex items-center gap-2">
                  <Scale className="h-3.5 w-3.5 text-cognac-light/80" />
                  Air Freight ({quote.totalWeightKg.toFixed(1)} kg · IN →{" "}
                  {destination.code})
                </span>
                <AnimatePresence mode="wait">
                  <motion.span
                    key={`frt-${currency}-${selectedQty}-${destination.code}`}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="font-mono text-bone tabular-nums"
                  >
                    {formatMoney(quote.freightUsd, currency, 0)}
                  </motion.span>
                </AnimatePresence>
              </div>

              <div className="flex items-center justify-between gap-2 text-sand">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="h-3.5 w-3.5 text-cognac-light/80" />
                  Est. Customs Duty ({(destination.dutyRate * 100).toFixed(1)}%
                  CIF)
                </span>
                <AnimatePresence mode="wait">
                  <motion.span
                    key={`dty-${currency}-${selectedQty}-${destination.code}`}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="font-mono text-bone tabular-nums"
                  >
                    {formatMoney(quote.dutyUsd, currency, 0)}
                  </motion.span>
                </AnimatePresence>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-stitched-strong bg-gradient-to-br from-cognac/15 via-obsidian/90 to-obsidian p-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-cognac-light">
                  Estimated Landed Cost ({currency})
                </p>
                <AnimatePresence mode="wait">
                  <motion.p
                    key={`tot-${currency}-${selectedQty}-${destination.code}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24, ease: LUXURY_EASE }}
                    className="mt-1 font-mono text-[28px] sm:text-[34px] font-semibold leading-none text-bone tabular-nums"
                  >
                    {formatMoney(quote.totalLandedUsd, currency, 0)}
                  </motion.p>
                </AnimatePresence>
              </div>
              <div className="text-left sm:text-right">
                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300/90">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Ready for Export
                </span>
                <p className="mt-1 font-mono text-[12px] text-sand tabular-nums">
                  {formatMoney(quote.perUnitLandedUsd, currency, 2)} landed /
                  unit
                </p>
              </div>
            </div>

            <p className="mt-3 text-center font-mono text-[10px] tracking-[0.04em] text-sand-dim">
              Client-side trade preview · FX reference anchored to USD
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
