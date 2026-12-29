"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Search,
  ArrowUpRight,
  Briefcase,
  Package,
  SlidersHorizontal,
  AlertCircle,
  ShoppingBag,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { apiFetch, Product } from "@/lib/api";
import { useCurrency } from "@/context/CurrencyContext";
import { useCart } from "@/context/CartContext";

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const CATEGORIES = [
  { id: "all", label: "All" },
  { id: "bag", label: "Bags" },
  { id: "jacket", label: "Jackets" },
  { id: "wallet", label: "Wallets" },
  { id: "belt", label: "Belts" },
  { id: "accessory", label: "Accessories" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest Arrivals" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];

function ProductGridCard({
  product,
  index,
}: {
  product: Product;
  index: number;
}) {
  const { currency, formatLocal } = useCurrency();
  const { addItem } = useCart();
  const [imgFailed, setImgFailed] = useState(false);

  const wholesalePrice =
    product.lowest_tier_price_converted ??
    product.lowest_tier_price_usd ??
    product.base_price_usd;
  const retailPrice =
    product.base_price_converted ?? product.base_price_usd;

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: Math.min(index * 0.04, 0.32), ease: LUXURY_EASE }}
      className="luxury-card group flex flex-col overflow-hidden rounded-[22px] transition-all duration-300 hover:border-stitched-strong"
    >
      <Link
        href={`/catalog/${product.id}`}
        className="relative block h-[240px] w-full overflow-hidden bg-gradient-to-br from-[#342115] via-[#19120E] to-[#0B0908]"
      >
        {product.image_url && !imgFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.image_url}
            alt={product.name}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover opacity-90 transition-transform duration-700 ease-out group-hover:scale-105 group-hover:opacity-100"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center opacity-30">
            <Briefcase className="h-14 w-14 text-cognac-light" />
          </div>
        )}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-obsidian/80 via-transparent to-obsidian/20"
          aria-hidden="true"
        />

        <div className="absolute left-3.5 right-3.5 top-3.5 flex items-start justify-between gap-2">
          <span className="rounded-full border border-stitched bg-obsidian/80 px-2.5 py-1 font-mono text-[10px] tracking-[0.08em] text-cognac-light backdrop-blur-md">
            HS {product.hs_code}
          </span>
          <span className="rounded-full border border-white/15 bg-obsidian/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-bone backdrop-blur-md">
            MOQ {product.moq}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-sand-dim">
            {product.category} · {product.sku}
          </span>
          <span className="font-mono text-[10px] text-sand-dim tabular-nums">
            {Number(product.weight_kg).toFixed(2)} kg
          </span>
        </div>

        <Link href={`/catalog/${product.id}`} className="mt-2 block">
          <h2 className="font-serif text-[23px] font-medium leading-[1.12] text-bone transition-colors group-hover:text-cognac-light">
            {product.name}
          </h2>
        </Link>

        {product.seller_company_name && (
          <p className="mt-1.5 truncate text-[12px] text-sand-dim">
            {product.seller_company_name}
          </p>
        )}

        <div className="mt-auto pt-4">
          <div className="stitch-divider mb-4" />
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-sand-dim">
                Wholesale from
              </p>
              <p className="font-mono text-[18px] font-semibold leading-tight text-bone tabular-nums">
                {formatLocal(wholesalePrice, currency, 2)}
                <span className="ml-1 text-[10.5px] font-normal text-sand-dim">
                  /ea
                </span>
              </p>
              <p className="font-mono text-[10.5px] text-sand-dim tabular-nums">
                Retail {formatLocal(retailPrice, currency, 2)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => addItem(product, product.moq >= 1 ? product.moq : 1, true)}
                aria-label={`Add ${product.name} to export cart`}
                title={`Add MOQ (${product.moq}) to Export Cart`}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-stitched bg-obsidian/80 px-3 text-[11.5px] font-medium text-cognac-light transition-all duration-300 hover:border-cognac-light hover:bg-cognac-light hover:text-obsidian"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
              <Link
                href={`/catalog/${product.id}`}
                aria-label={`View pricing tiers for ${product.name}`}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-stitched bg-obsidian/80 text-bone transition-all duration-300 group-hover:border-cognac-light group-hover:bg-cognac-light group-hover:text-obsidian"
              >
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

function CatalogContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { currency } = useCurrency();

  const initialCategory = searchParams.get("category") || "all";
  const [category, setCategory] = useState<string>(initialCategory);
  const [searchInput, setSearchInput] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [sort, setSort] = useState<string>("newest");
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const paramCat = searchParams.get("category") || "all";
    setCategory(paramCat);
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput.trim()), 260);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (category && category !== "all") params.set("category", category);
        if (debouncedSearch) params.set("search", debouncedSearch);
        params.set("currency", currency);
        params.set("sort", sort);

        const data = await apiFetch<Product[]>(`/api/products?${params.toString()}`);
        if (active) setProducts(data);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load catalog products."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProducts();
    return () => {
      active = false;
    };
  }, [category, debouncedSearch, currency, sort]);

  const handleCategoryChange = (nextCategory: string) => {
    setCategory(nextCategory);
    if (nextCategory === "all") {
      router.replace("/catalog", { scroll: false });
    } else {
      router.replace(`/catalog?category=${nextCategory}`, { scroll: false });
    }
  };

  return (
    <main className="relative flex-1 w-full">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[380px] bg-cognac-radial"
        aria-hidden="true"
      />

      <div className="relative mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 sm:py-14 lg:px-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: LUXURY_EASE }}
          className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between"
        >
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cognac-light">
              Live Export Catalog
            </p>
            <h1 className="mt-2 font-serif text-[38px] font-medium leading-[1.06] text-bone sm:text-[48px] lg:text-[54px]">
              Trade-ready leather goods.
            </h1>
            <p className="mt-2 max-w-[560px] text-[14.5px] leading-[1.65] text-sand">
              Explore full-grain bags, outerwear, wallets, belts, and travel
              accessories priced directly in{" "}
              <span className="font-mono text-cognac-light">{currency}</span>{" "}
              with live wholesale tier breaks.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-stitched bg-charcoal/80 px-4 py-2 font-mono text-[11.5px] text-sand lg:self-auto">
            <Package className="h-3.5 w-3.5 text-cognac-light" />
            <span className="tabular-nums">{products.length}</span> active SKUs
          </div>
        </motion.div>

        {/* Controls Bar: Search, Category Pills, Sort */}
        <div className="luxury-card mb-8 rounded-[22px] p-4 sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full lg:max-w-[380px]">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sand-dim" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search name, SKU, or HS code..."
                className="w-full rounded-full border border-stitched bg-obsidian/80 py-2.5 pl-10 pr-4 text-[13.5px] text-bone placeholder:text-sand-dim/80 outline-none transition-all focus:border-cognac-light focus:ring-2 focus:ring-cognac/20"
              />
            </div>

            <div className="flex items-center gap-2.5 self-start lg:self-auto">
              <SlidersHorizontal className="h-4 w-4 text-cognac-light shrink-0" />
              <label htmlFor="catalog-sort" className="sr-only">
                Sort products
              </label>
              <select
                id="catalog-sort"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="rounded-full border border-stitched bg-obsidian/85 px-4 py-2 text-[13px] text-bone outline-none transition-colors focus:border-cognac-light"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option
                    key={opt.value}
                    value={opt.value}
                    className="bg-charcoal"
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Animated Category Filter Pills */}
          <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategoryChange(cat.id)}
                  className={`relative shrink-0 rounded-full border px-4 py-1.5 text-[12.5px] font-medium transition-colors ${
                    active
                      ? "border-cognac-light text-obsidian"
                      : "border-stitched bg-obsidian/60 text-sand hover:border-stitched-strong hover:text-bone"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="catalog-cat-pill"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-cognac-light to-cognac"
                    />
                  )}
                  <span className="relative z-10">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div
            role="alert"
            className="mb-8 flex items-start gap-2.5 rounded-2xl border border-red-400/30 bg-red-950/35 px-4 py-3.5 text-[13.5px] text-red-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
            <span>{error}</span>
          </div>
        )}

        {/* Loading Skeleton Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="luxury-card h-[420px] animate-pulse rounded-[22px] bg-charcoal/70"
              />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="luxury-card flex flex-col items-center justify-center rounded-[24px] px-6 py-20 text-center">
            <Briefcase className="h-10 w-10 text-cognac-light/70" />
            <h2 className="mt-4 font-serif text-[28px] text-bone">
              No matching products found
            </h2>
            <p className="mt-2 max-w-[420px] text-[14px] text-sand">
              Try clearing your search query or switching to a different export
              category.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                handleCategoryChange("all");
              }}
              className="mt-6 rounded-full border border-stitched-strong px-5 py-2.5 text-[13px] font-medium text-cognac-light transition-colors hover:bg-cognac/15"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product, index) => (
              <ProductGridCard
                key={product.id}
                product={product}
                index={index}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

export default function CatalogPage() {
  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-clip bg-obsidian">
      <Navbar />
      <Suspense
        fallback={
          <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-16 sm:px-6 lg:px-10">
            <div className="luxury-card h-[420px] animate-pulse rounded-[22px]" />
          </main>
        }
      >
        <CatalogContent />
      </Suspense>
      <Footer />
    </div>
  );
}
