import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Compass } from "lucide-react";
import { LeatherFlowMark } from "@/components/LeatherFlowMark";

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-x-clip bg-obsidian px-4 py-16 text-center">
      <div
        className="pointer-events-none absolute inset-0 bg-cognac-radial"
        aria-hidden="true"
      />
      <div className="luxury-card relative z-10 flex w-full max-w-[540px] flex-col items-center rounded-[28px] p-8 sm:p-10">
        <LeatherFlowMark className="h-9 w-9" />
        <span className="mt-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-stitched bg-obsidian text-cognac-light">
          <Compass className="h-6 w-6" />
        </span>
        <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.22em] text-cognac-light">
          Error 404
        </p>
        <h1 className="mt-2 font-serif text-[36px] font-medium leading-tight text-bone sm:text-[44px]">
          Route not found
        </h1>
        <p className="mt-3 max-w-[390px] text-[14.5px] leading-[1.65] text-sand">
          The page or export listing you requested has moved or is no longer
          available.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-stitched px-6 py-2.5 text-[13.5px] font-medium text-bone transition-colors hover:border-stitched-strong hover:bg-charcoal-elevated"
          >
            <ArrowLeft className="h-4 w-4" />
            Home
          </Link>
          <Link
            href="/catalog"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-cognac-light to-cognac px-6 py-2.5 text-[13.5px] font-semibold text-obsidian transition-all hover:brightness-105"
          >
            Explore Catalog
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
