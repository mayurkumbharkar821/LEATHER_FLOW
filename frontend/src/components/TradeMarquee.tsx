"use client";

import React from "react";
import {
  FileCheck2,
  Layers,
  Globe2,
  ScanEye,
  Coins,
  Plane,
  ShieldCheck,
  PackageCheck,
} from "lucide-react";

const MARQUEE_ITEMS = [
  { icon: FileCheck2, text: "HS Code 4202 Ready" },
  { icon: Layers, text: "Instant MOQ Tier Breaks" },
  { icon: Globe2, text: "Automated Customs Estimation" },
  { icon: ScanEye, text: "Visual Craft QC" },
  { icon: Coins, text: "Multi-Currency Settlement" },
  { icon: Plane, text: "Air & Sea Export Corridors" },
  { icon: ShieldCheck, text: "Verified Tannery Provenance" },
  { icon: PackageCheck, text: "Consolidated Carton Packing" },
];

export default function TradeMarquee() {
  const repeated = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];

  return (
    <div
      className="marquee-track relative w-full overflow-hidden border-y border-stitched bg-charcoal/70 py-4"
      aria-label="Global export capabilities"
    >
      <div
        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 sm:w-28 bg-gradient-to-r from-obsidian to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 sm:w-28 bg-gradient-to-l from-obsidian to-transparent"
        aria-hidden="true"
      />

      <div className="marquee-content flex w-max animate-marquee items-center gap-8 sm:gap-12">
        {repeated.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div
              key={`${item.text}-${idx}`}
              className="flex shrink-0 items-center gap-2.5 text-sand transition-colors hover:text-bone"
            >
              <Icon
                className="h-4 w-4 text-cognac-light shrink-0"
                aria-hidden="true"
              />
              <span className="font-mono text-[11.5px] uppercase tracking-[0.14em] whitespace-nowrap">
                {item.text}
              </span>
              <span
                className="ml-6 sm:ml-10 h-1 w-1 rounded-full bg-cognac/45"
                aria-hidden="true"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
