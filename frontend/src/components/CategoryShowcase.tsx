"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Briefcase } from "lucide-react";
import {
  SHOWCASE_CATEGORIES,
  CategoryCardData,
  formatMoney,
} from "@/lib/tradeData";
import { useCurrency } from "./CurrencyContext";

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function CategoryCard({
  item,
  index,
}: {
  item: CategoryCardData;
  index: number;
}) {
  const { currency } = useCurrency();
  const [imgFailed, setImgFailed] = useState(false);

  const categoryMap: Record<string, string> = {
    bags: "bag",
    jackets: "jacket",
    wallets: "wallet",
    belts: "belt",
  };
  const queryCategory = categoryMap[item.id] ?? item.id;

  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: 0.65,
        delay: index * 0.07,
        ease: LUXURY_EASE,
      }}
      className="group relative flex h-[390px] sm:h-[420px] flex-col justify-between overflow-hidden rounded-[22px] border border-stitched bg-charcoal transition-all duration-500 hover:border-stitched-strong hover:shadow-[0_28px_70px_-30px_rgba(200,138,75,0.28)]"
    >
      <div
        className={`absolute inset-0 bg-gradient-to-br ${item.gradientClass}`}
        aria-hidden="true"
      />

      {!imgFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.imageUrl}
          alt={item.title}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover opacity-80 transition-transform duration-700 ease-out group-hover:scale-105 group-hover:opacity-90"
        />
      ) : (
        <div
          className="absolute inset-0 flex items-center justify-center opacity-20"
          aria-hidden="true"
        >
          <Briefcase className="h-24 w-24 text-cognac-light" />
        </div>
      )}

      <div
        className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/55 to-obsidian/20"
        aria-hidden="true"
      />

      <div className="relative z-10 flex items-start justify-between gap-2 p-5">
        <span className="rounded-full border border-stitched bg-obsidian/70 px-2.5 py-1 font-mono text-[10px] tracking-[0.1em] text-cognac-light backdrop-blur-md">
          {item.hsCode}
        </span>
        <span className="rounded-full border border-white/15 bg-obsidian/70 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-bone backdrop-blur-md">
          {item.moqLabel}
        </span>
      </div>

      <div className="relative z-10 p-5 sm:p-6">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-cognac-light/90">
          {item.leadTime}
        </p>
        <h3 className="mt-1.5 font-serif text-[28px] font-medium leading-[1.08] text-bone">
          {item.title}
        </h3>
        <p className="mt-1.5 text-[13.5px] leading-[1.55] text-sand">
          {item.subtitle}
        </p>

        <div className="stitch-divider my-4" />

        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-sand-dim">
              Export from
            </p>
            <p className="font-mono text-[16px] font-semibold text-bone tabular-nums">
              {formatMoney(item.startingUsd, currency, 0)}
              <span className="text-[11px] font-normal text-sand-dim">
                /unit
              </span>
            </p>
          </div>
          <Link
            href={`/catalog?category=${queryCategory}`}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-stitched bg-obsidian/75 text-bone transition-all duration-300 group-hover:border-cognac-light group-hover:bg-cognac-light group-hover:text-obsidian"
            aria-label={`Browse ${item.title} in catalog`}
          >
            <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}

export default function CategoryShowcase() {
  return (
    <section
      id="catalog"
      className="relative w-full scroll-mt-20 border-t border-stitched bg-charcoal/35 py-20 sm:py-24 lg:py-28"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.65, ease: LUXURY_EASE }}
          className="mb-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between lg:mb-14"
        >
          <div className="max-w-[600px]">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cognac-light">
              Curated Export Collections
            </p>
            <h2 className="mt-3 font-serif text-[34px] font-medium leading-[1.08] text-bone sm:text-[44px] lg:text-[50px]">
              Four core silhouettes, customs-coded for rapid dispatch.
            </h2>
          </div>
          <Link
            href="/catalog"
            className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[11.5px] uppercase tracking-[0.14em] text-cognac-light transition-colors hover:text-bone"
          >
            View Full Catalog
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </motion.div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4 lg:gap-6">
          {SHOWCASE_CATEGORIES.map((category, idx) => (
            <CategoryCard key={category.id} item={category} index={idx} />
          ))}
        </div>
      </div>
    </section>
  );
}
