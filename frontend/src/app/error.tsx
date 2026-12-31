"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, RotateCcw } from "lucide-react";
import { LeatherFlowMark } from "@/components/LeatherFlowMark";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("LeatherFlow UI error:", error);
  }, [error]);

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-x-clip bg-obsidian px-4 py-16 text-center">
      <div
        className="pointer-events-none absolute inset-0 bg-cognac-radial"
        aria-hidden="true"
      />
      <div className="luxury-card relative z-10 flex w-full max-w-[540px] flex-col items-center rounded-[28px] p-8 sm:p-10">
        <LeatherFlowMark className="h-9 w-9" />
        <span className="mt-5 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-red-400/35 bg-red-950/35 text-red-200">
          <AlertCircle className="h-6 w-6" />
        </span>
        <p className="mt-4 font-mono text-[10.5px] uppercase tracking-[0.2em] text-cognac-light">
          Something Went Wrong
        </p>
        <h1 className="mt-2 font-serif text-[34px] font-medium leading-tight text-bone sm:text-[40px]">
          Unable to display this view
        </h1>
        <p className="mt-3 max-w-[400px] text-[14px] leading-[1.65] text-sand">
          An unexpected error interrupted this page. You can retry loading it or
          return to the LeatherFlow storefront.
        </p>
        {error.digest && (
          <p className="mt-3 rounded-full border border-stitched bg-obsidian/70 px-3 py-1 font-mono text-[10px] text-sand-dim">
            Ref: {error.digest}
          </p>
        )}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-cognac-light to-cognac px-6 py-2.5 text-[13.5px] font-semibold text-obsidian transition-all hover:brightness-105"
          >
            <RotateCcw className="h-4 w-4" />
            Try Again
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-stitched px-6 py-2.5 text-[13.5px] font-medium text-bone transition-colors hover:border-stitched-strong hover:bg-charcoal-elevated"
          >
            <ArrowLeft className="h-4 w-4" />
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
