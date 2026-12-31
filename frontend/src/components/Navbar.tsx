"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Menu,
  X,
  Globe2,
  ArrowUpRight,
  LogOut,
  ShoppingBag,
} from "lucide-react";
import { CURRENCIES, CurrencyCode } from "@/lib/tradeData";
import { useCurrency } from "./CurrencyContext";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { LeatherFlowMark } from "./LeatherFlowMark";

const NAV_LINKS = [
  { label: "Catalog", href: "/catalog" },
  { label: "Orders", href: "/orders" },
  { label: "Seller Studio", href: "/seller/products" },
  { label: "Analytics", href: "/seller/analytics" },
];

export default function Navbar() {
  const { currency, setCurrency } = useCurrency();
  const { user, logout, loading } = useAuth();
  const { itemCount, openCart } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const roleBadgeClass =
    user?.role === "seller"
      ? "border-cognac-light/50 bg-cognac/20 text-cognac-light"
      : user?.role === "admin"
      ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
      : "border-stitched bg-charcoal-elevated text-bone";

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full transition-all duration-300 ${
          scrolled
            ? "bg-obsidian/85 backdrop-blur-xl border-b border-stitched shadow-[0_12px_40px_-20px_rgba(0,0,0,0.9)]"
            : "bg-obsidian/60 backdrop-blur-md border-b border-[rgba(212,163,115,0.08)]"
        }`}
      >
        <div className="mx-auto flex h-[72px] w-full max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 group focus:outline-none"
            aria-label="LeatherFlow Home"
          >
            <LeatherFlowMark className="h-8 w-8 transition-transform duration-300 group-hover:scale-105" />
            <div className="flex flex-col leading-none">
              <span className="font-serif text-[21px] sm:text-[23px] font-semibold tracking-[0.04em] text-bone">
                Leather<span className="text-cognac-light">Flow</span>
              </span>
              <span className="font-mono text-[9px] uppercase tracking-[0.22em] text-sand-dim mt-0.5 hidden sm:block">
                Global Export
              </span>
            </div>
          </Link>

          <nav
            className="hidden xl:flex items-center gap-6"
            aria-label="Primary Navigation"
          >
            {NAV_LINKS.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="relative text-[13.5px] font-medium tracking-[0.01em] text-sand transition-colors duration-200 hover:text-bone after:absolute after:-bottom-1 after:left-0 after:h-[1px] after:w-0 after:bg-cognac-light after:transition-all after:duration-300 hover:after:w-full"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5">
            <div
              className="flex items-center rounded-full border border-stitched bg-charcoal/90 p-1"
              role="group"
              aria-label="Select settlement currency"
            >
              <Globe2
                className="ml-2 mr-1.5 h-3.5 w-3.5 text-cognac-light shrink-0"
                aria-hidden="true"
              />
              {CURRENCIES.map((c) => {
                const active = currency === c.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => setCurrency(c.code as CurrencyCode)}
                    className={`relative rounded-full px-2 py-1 font-mono text-[10.5px] font-medium transition-colors duration-200 ${
                      active ? "text-obsidian" : "text-sand hover:text-bone"
                    }`}
                    aria-pressed={active}
                  >
                    {active && (
                      <motion.span
                        layoutId="nav-currency-pill"
                        transition={{
                          type: "spring",
                          stiffness: 460,
                          damping: 34,
                        }}
                        className="absolute inset-0 rounded-full bg-gradient-to-r from-cognac-light to-cognac"
                      />
                    )}
                    <span className="relative z-10">{c.code}</span>
                  </button>
                );
              })}
            </div>

            {/* Live Cart Button */}
            <button
              type="button"
              onClick={openCart}
              aria-label="Open export cart"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-stitched bg-charcoal/90 text-bone transition-colors hover:border-stitched-strong hover:text-cognac-light"
            >
              <ShoppingBag className="h-4 w-4" />
              <AnimatePresence>
                {itemCount > 0 && (
                  <motion.span
                    key="cart-badge-desktop"
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-cognac-light px-1 font-mono text-[9.5px] font-bold text-obsidian"
                  >
                    {itemCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            {!loading && user ? (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 rounded-full border border-stitched bg-charcoal/90 py-1.5 pl-3 pr-1.5"
              >
                <span className="max-w-[115px] truncate text-[12.5px] font-medium text-bone">
                  {user.full_name}
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] ${roleBadgeClass}`}
                >
                  {user.role}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-stitched text-sand transition-colors hover:border-stitched-strong hover:text-bone"
                  aria-label="Log out"
                  title="Log out"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-full border border-stitched px-3.5 py-2 text-[12.5px] font-medium text-bone transition-all duration-200 hover:border-stitched-strong hover:bg-charcoal-soft"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="group inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-cognac-light to-cognac px-3.5 py-2 text-[12.5px] font-semibold text-obsidian shadow-[0_0_24px_-8px_rgba(224,169,109,0.75)] transition-all duration-200 hover:brightness-110"
                >
                  Get Started
                  <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </>
            )}
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <span className="rounded-full border border-stitched bg-charcoal/90 px-2.5 py-1 font-mono text-[10.5px] text-cognac-light">
              {currency}
            </span>
            <button
              type="button"
              onClick={openCart}
              aria-label="Open export cart"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-stitched bg-charcoal text-bone"
            >
              <ShoppingBag className="h-4 w-4" />
              {itemCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-cognac-light px-1 font-mono text-[9.5px] font-bold text-obsidian">
                  {itemCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-stitched bg-charcoal text-bone transition-colors hover:border-stitched-strong"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
              aria-hidden="true"
            />
            <motion.aside
              key="drawer-panel"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 32 }}
              className="fixed right-0 top-0 z-50 flex h-full w-full max-w-[340px] flex-col border-l border-stitched bg-charcoal p-6 shadow-2xl"
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
            >
              <div className="flex items-center justify-between pb-5 border-b border-stitched">
                <div className="flex items-center gap-2.5">
                  <LeatherFlowMark className="h-7 w-7" />
                  <span className="font-serif text-[21px] font-semibold text-bone">
                    Leather<span className="text-cognac-light">Flow</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-stitched text-sand transition-colors hover:text-bone hover:border-stitched-strong"
                  aria-label="Close navigation menu"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav
                className="flex flex-col gap-1 py-6"
                aria-label="Mobile Navigation"
              >
                {NAV_LINKS.map((link, idx) => (
                  <motion.div
                    key={link.label}
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 + idx * 0.04, duration: 0.28 }}
                  >
                    <Link
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center justify-between rounded-xl px-3 py-3 text-[15px] font-medium text-bone transition-colors hover:bg-charcoal-elevated hover:text-cognac-light"
                    >
                      <span>{link.label}</span>
                      <ArrowUpRight className="h-4 w-4 text-sand-dim" />
                    </Link>
                  </motion.div>
                ))}
              </nav>

              <div className="stitch-divider my-2" />

              <div className="py-5">
                <p className="mb-3 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-sand">
                  <Globe2 className="h-3.5 w-3.5 text-cognac-light" />
                  Currency Settlement
                </p>
                <div className="grid grid-cols-5 gap-1.5">
                  {CURRENCIES.map((c) => {
                    const active = currency === c.code;
                    return (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => setCurrency(c.code as CurrencyCode)}
                        className={`rounded-lg border py-2 font-mono text-[11px] font-medium transition-all ${
                          active
                            ? "border-cognac-light bg-cognac-light text-obsidian"
                            : "border-stitched bg-obsidian/60 text-sand hover:text-bone"
                        }`}
                      >
                        {c.code}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-auto flex flex-col gap-3 pt-4 border-t border-stitched">
                {!loading && user ? (
                  <>
                    <div className="flex items-center justify-between rounded-xl border border-stitched bg-obsidian/70 px-3.5 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold text-bone">
                          {user.full_name}
                        </p>
                        <p className="truncate text-[11.5px] text-sand-dim">
                          {user.email}
                        </p>
                      </div>
                      <span
                        className={`ml-2 shrink-0 rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] ${roleBadgeClass}`}
                      >
                        {user.role}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setMobileOpen(false);
                      }}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-stitched px-4 py-3 text-[14px] font-medium text-bone transition-colors hover:border-stitched-strong hover:bg-charcoal-elevated"
                    >
                      <LogOut className="h-4 w-4 text-cognac-light" />
                      Log Out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex w-full items-center justify-center rounded-full border border-stitched px-4 py-3 text-[14px] font-medium text-bone transition-colors hover:border-stitched-strong hover:bg-charcoal-elevated"
                    >
                      Sign In
                    </Link>
                    <Link
                      href="/register"
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-cognac-light to-cognac px-4 py-3 text-[14px] font-semibold text-obsidian shadow-[0_0_24px_-8px_rgba(224,169,109,0.75)]"
                    >
                      Get Started
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
