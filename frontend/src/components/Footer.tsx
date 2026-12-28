import React from "react";
import { LeatherFlowMark } from "./LeatherFlowMark";

const FOOTER_COLUMNS = [
  {
    heading: "Trade Catalog",
    links: [
      { label: "Structured Bags", href: "#catalog" },
      { label: "Outerwear & Jackets", href: "#catalog" },
      { label: "Small Leather Goods", href: "#catalog" },
      { label: "Belts & Straps", href: "#catalog" },
    ],
  },
  {
    heading: "Export Platform",
    links: [
      { label: "Tiered MOQ Pricing", href: "#capabilities" },
      { label: "Landed Cost Estimator", href: "#quote-preview" },
      { label: "Craft QC Inspection", href: "#capabilities" },
      { label: "Demand Analytics", href: "#capabilities" },
    ],
  },
  {
    heading: "Trade Corridors",
    links: [
      { label: "India → United States", href: "#quote-preview" },
      { label: "India → European Union", href: "#quote-preview" },
      { label: "India → United Kingdom", href: "#quote-preview" },
      { label: "India → UAE (GCC)", href: "#quote-preview" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="w-full border-t border-stitched bg-obsidian">
      <div className="mx-auto w-full max-w-[1440px] px-4 py-14 sm:px-6 sm:py-16 lg:px-10">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <a href="#top" className="inline-flex items-center gap-2.5">
              <LeatherFlowMark className="h-8 w-8" />
              <span className="font-serif text-[23px] font-semibold tracking-[0.04em] text-bone">
                Leather<span className="text-cognac-light">Flow</span>
              </span>
            </a>
            <p className="mt-4 max-w-[380px] text-[14px] leading-[1.7] text-sand">
              Cross-border B2B and B2C leather goods export platform connecting
              certified tanneries directly with international boutiques,
              retailers, and private-label importers.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-stitched bg-charcoal px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-sand">
                HS 4202 / 4203
              </span>
              <span className="rounded-full border border-stitched bg-charcoal px-3 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-sand">
                USD · EUR · GBP · AED · INR
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-2 lg:col-span-7">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.heading}>
                <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-cognac-light">
                  {col.heading}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        className="text-[13.5px] text-sand transition-colors hover:text-bone"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="stitch-divider my-10" />

        <div className="flex flex-col items-start justify-between gap-3 text-[12px] text-sand-dim sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} LeatherFlow. All rights reserved.</p>
          <p className="font-mono text-[11px] tracking-[0.06em]">
            Cross-Border B2B & B2C Leather Trade Infrastructure
          </p>
        </div>
      </div>
    </footer>
  );
}
