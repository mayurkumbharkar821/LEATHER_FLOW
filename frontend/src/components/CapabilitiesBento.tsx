"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Layers,
  Globe2,
  ScanEye,
  BarChart3,
  Plane,
  CheckCircle2,
  ArrowUpRight,
} from "lucide-react";

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface SpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

function SpotlightCard({
  children,
  className = "",
  delay = 0,
}: SpotlightCardProps) {
  const [coords, setCoords] = useState<{ x: number; y: number; active: boolean }>(
    { x: 0, y: 0, active: false }
  );

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setCoords({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.65, delay, ease: LUXURY_EASE }}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setCoords((prev) => ({ ...prev, active: false }))}
      className={`luxury-card group relative overflow-hidden rounded-[22px] p-6 sm:p-7 transition-colors duration-300 hover:border-stitched-strong ${className}`}
    >
      <div
        className="pointer-events-none absolute -inset-px rounded-[22px] transition-opacity duration-300"
        style={{
          opacity: coords.active ? 1 : 0,
          background: `radial-gradient(360px circle at ${coords.x}px ${coords.y}px, rgba(224, 169, 109, 0.14), transparent 55%)`,
        }}
        aria-hidden="true"
      />
      <div className="relative z-10 flex h-full flex-col">{children}</div>
    </motion.div>
  );
}

const TIER_BARS = [
  { label: "1–9", price: "$240", width: "100%", note: "B2C" },
  { label: "10–49", price: "$178", width: "74%", note: "−26%" },
  { label: "50–199", price: "$132", width: "55%", note: "−45%" },
  { label: "200+", price: "$114", width: "47%", note: "−52%" },
];

const TRADE_ROUTES = [
  { code: "US", port: "Newark / LAX", duty: "8.5%", days: "5–7d" },
  { code: "EU", port: "Frankfurt", duty: "3.7%", days: "4–6d" },
  { code: "UK", port: "Heathrow", duty: "4.0%", days: "4–6d" },
];

const SPARKLINE_BARS = [
  { month: "Jul", value: 44 },
  { month: "Aug", value: 58 },
  { month: "Sep", value: 51 },
  { month: "Oct", value: 74 },
  { month: "Nov", value: 89 },
  { month: "Dec", value: 96 },
  { month: "Jan", value: 78 },
  { month: "Feb", value: 84 },
];

export default function CapabilitiesBento() {
  return (
    <section
      id="capabilities"
      className="relative w-full scroll-mt-20 py-20 sm:py-24 lg:py-28"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.65, ease: LUXURY_EASE }}
          className="mb-12 flex flex-col gap-4 lg:mb-14 lg:flex-row lg:items-end lg:justify-between"
        >
          <div className="max-w-[660px]">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cognac-light">
              Export Trade Infrastructure
            </p>
            <h2 className="mt-3 font-serif text-[34px] font-medium leading-[1.08] text-bone sm:text-[44px] lg:text-[50px]">
              Precision tooling from tannery bench to destination port.
            </h2>
          </div>
          <p className="max-w-[380px] text-[14.5px] leading-[1.65] text-sand">
            Every order flows through structured tier breaks, HS-indexed duty
            logic, visual inspection logs, and multi-corridor demand planning.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          <SpotlightCard delay={0.04} className="md:col-span-2 lg:col-span-2">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-stitched bg-obsidian/80 text-cognac-light">
                  <Layers className="h-5 w-5" />
                </div>
                <h3 className="mt-5 font-serif text-[26px] font-medium leading-tight text-bone sm:text-[30px]">
                  Dynamic B2B/B2C Tiered Pricing Engine
                </h3>
                <p className="mt-2 max-w-[540px] text-[14px] leading-[1.65] text-sand">
                  Automatically enforce MOQ breaks per SKU without spreadsheets.
                  Retail buyers receive instant sample pricing while importers
                  unlock container-grade unit margins in real time.
                </p>
              </div>
              <a
                href="#quote-preview"
                className="hidden sm:inline-flex shrink-0 items-center gap-1 rounded-full border border-stitched px-3 py-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-cognac-light transition-colors hover:border-stitched-strong hover:bg-obsidian/60"
              >
                Try Live
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>

            <div className="mt-8 space-y-3 rounded-2xl border border-stitched bg-obsidian/70 p-4 sm:p-5">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.14em] text-sand-dim">
                <span>Quantity Break</span>
                <span>Unit Cost Compression</span>
              </div>
              {TIER_BARS.map((tier, idx) => (
                <div
                  key={tier.label}
                  className="grid grid-cols-[64px_1fr_54px] items-center gap-3 sm:grid-cols-[78px_1fr_110px]"
                >
                  <span className="font-mono text-[11.5px] text-bone tabular-nums">
                    {tier.label}
                  </span>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-charcoal-elevated">
                    <motion.div
                      initial={{ width: 0 }}
                      whileInView={{ width: tier.width }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{
                        duration: 0.9,
                        delay: 0.14 + idx * 0.08,
                        ease: LUXURY_EASE,
                      }}
                      className={`h-full rounded-full ${
                        idx === 2
                          ? "bg-gradient-to-r from-cognac-light to-cognac"
                          : "bg-gradient-to-r from-cognac/70 to-cognac-deep"
                      }`}
                    />
                  </div>
                  <div className="flex items-center justify-end gap-2 font-mono text-[11.5px] tabular-nums">
                    <span className="text-bone font-medium">{tier.price}</span>
                    <span className="hidden sm:inline-block rounded bg-charcoal-elevated px-1.5 py-0.5 text-[9.5px] text-cognac-light">
                      {tier.note}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </SpotlightCard>

          <SpotlightCard delay={0.1}>
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-stitched bg-obsidian/80 text-cognac-light">
              <Globe2 className="h-5 w-5" />
            </div>
            <h3 className="mt-5 font-serif text-[25px] font-medium leading-tight text-bone sm:text-[28px]">
              Landed Cost & Customs Duty Estimator
            </h3>
            <p className="mt-2 text-[14px] leading-[1.65] text-sand">
              Transparent CIF freight, HS-code tariffs, and locked FX quotes
              before purchase orders leave the dock.
            </p>

            <div className="mt-auto pt-7">
              <div className="rounded-2xl border border-stitched bg-obsidian/70 p-4">
                <div className="mb-4 flex items-center justify-between">
                  <span className="rounded-md bg-cognac/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-cognac-light">
                    IN · Origin
                  </span>
                  <div className="relative mx-3 h-[1px] flex-1 bg-[rgba(212,163,115,0.28)]">
                    <motion.span
                      animate={{ left: ["0%", "88%", "0%"] }}
                      transition={{
                        duration: 5,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                      className="absolute -top-2 text-cognac-light"
                    >
                      <Plane className="h-3.5 w-3.5 rotate-0" />
                    </motion.span>
                  </div>
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.1em] text-sand">
                    Global
                  </span>
                </div>

                <div className="space-y-2">
                  {TRADE_ROUTES.map((r) => (
                    <div
                      key={r.code}
                      className="flex items-center justify-between rounded-lg border border-[rgba(212,163,115,0.08)] bg-charcoal/80 px-3 py-2 font-mono text-[11px]"
                    >
                      <span className="font-semibold text-bone">
                        IN → {r.code}
                      </span>
                      <span className="hidden sm:inline text-sand-dim">
                        {r.port}
                      </span>
                      <span className="text-cognac-light tabular-nums">
                        {r.duty}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </SpotlightCard>

          <SpotlightCard delay={0.14}>
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-stitched bg-obsidian/80 text-cognac-light">
              <ScanEye className="h-5 w-5" />
            </div>
            <h3 className="mt-5 font-serif text-[25px] font-medium leading-tight text-bone sm:text-[28px]">
              Automated Product Inspection & Tagging
            </h3>
            <p className="mt-2 text-[14px] leading-[1.65] text-sand">
              Structured visual checks flag stitch integrity, grain consistency,
              and category alignment prior to carton sealing.
            </p>

            <div className="mt-auto pt-7">
              <div className="relative overflow-hidden rounded-2xl border border-stitched bg-obsidian/80 p-4">
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-10 animate-scanline bg-gradient-to-b from-transparent via-cognac-light/20 to-cognac-light/5 border-b border-cognac-light/45"
                  aria-hidden="true"
                />

                <div className="flex items-center justify-between pb-3 border-b border-[rgba(212,163,115,0.1)]">
                  <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-sand">
                    Lot #KN-4092
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    Passed
                  </span>
                </div>

                <div className="mt-3 space-y-2 font-mono text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-sand-dim">Predicted Class</span>
                    <span className="text-bone">bag · 4202.91</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sand-dim">Grain Uniformity</span>
                    <span className="text-cognac-light tabular-nums">98.4%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sand-dim">Hardware Finish</span>
                    <span className="text-bone">Brushed Brass</span>
                  </div>
                </div>
              </div>
            </div>
          </SpotlightCard>

          <SpotlightCard delay={0.18} className="md:col-span-2 lg:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-[520px]">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-stitched bg-obsidian/80 text-cognac-light">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <h3 className="mt-5 font-serif text-[26px] font-medium leading-tight text-bone sm:text-[30px]">
                  Regional Demand & Export Analytics
                </h3>
                <p className="mt-2 text-[14px] leading-[1.65] text-sand">
                  Track seasonal SKU velocity across North America, Europe, and
                  the Gulf to schedule tannery batches weeks ahead of peak
                  import cycles.
                </p>
              </div>
              <div className="rounded-xl border border-stitched bg-obsidian/70 px-3.5 py-2.5 text-left sm:text-right">
                <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-sand-dim">
                  Q4 Export Index
                </p>
                <p className="mt-0.5 font-mono text-[20px] font-semibold text-cognac-light tabular-nums">
                  +28.4%
                </p>
              </div>
            </div>

            <div className="mt-8 rounded-2xl border border-stitched bg-obsidian/70 p-4 sm:p-5">
              <div className="flex h-32 items-end justify-between gap-2 sm:gap-3.5">
                {SPARKLINE_BARS.map((bar, idx) => (
                  <div
                    key={bar.month}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                  >
                    <div className="relative flex h-full w-full items-end">
                      <motion.div
                        initial={{ height: 0 }}
                        whileInView={{ height: `${bar.value}%` }}
                        viewport={{ once: true, amount: 0.3 }}
                        transition={{
                          duration: 0.75,
                          delay: 0.08 + idx * 0.05,
                          ease: LUXURY_EASE,
                        }}
                        className={`w-full rounded-t-md transition-all duration-300 group-hover:brightness-110 ${
                          idx >= 4
                            ? "bg-gradient-to-t from-cognac-deep via-cognac to-cognac-light"
                            : "bg-gradient-to-t from-charcoal-elevated to-cognac/45"
                        }`}
                      />
                    </div>
                    <span className="font-mono text-[10px] text-sand-dim">
                      {bar.month}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </SpotlightCard>
        </div>
      </div>
    </section>
  );
}
