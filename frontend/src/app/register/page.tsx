"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  ShoppingBag,
  Store,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import { LeatherFlowMark } from "@/components/LeatherFlowMark";

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const COUNTRIES = [
  { code: "US", label: "United States (US)" },
  { code: "DE", label: "Germany (DE)" },
  { code: "GB", label: "United Kingdom (GB)" },
  { code: "AE", label: "United Arab Emirates (AE)" },
  { code: "AU", label: "Australia (AU)" },
  { code: "CA", label: "Canada (CA)" },
  { code: "IN", label: "India (IN)" },
  { code: "JP", label: "Japan (JP)" },
];

const CURRENCY_OPTIONS = ["USD", "EUR", "GBP", "AED", "INR", "AUD", "CAD", "JPY"];

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();

  const [role, setRole] = useState<"buyer" | "seller">("buyer");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [countryCode, setCountryCode] = useState("US");
  const [preferredCurrency, setPreferredCurrency] = useState("USD");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRoleSwitch = (nextRole: "buyer" | "seller") => {
    setRole(nextRole);
    setError(null);
    if (nextRole === "seller" && countryCode === "US") {
      setCountryCode("IN");
    }
  };

  const passwordStrong = password.length >= 8;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    if (!passwordStrong) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (role === "seller" && !companyName.trim()) {
      setError("Please provide your tannery or export company name.");
      return;
    }

    setSubmitting(true);
    try {
      await register({
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        role,
        company_name: companyName.trim() || null,
        country_code: countryCode,
        preferred_currency: preferredCurrency,
      });
      router.push("/");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to create account. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-clip bg-obsidian">
      <div
        className="pointer-events-none absolute inset-0 bg-cognac-radial"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-cognac-side"
        aria-hidden="true"
      />

      <header className="relative z-10 mx-auto flex h-[72px] w-full max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-10">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 group"
          aria-label="Back to LeatherFlow home"
        >
          <LeatherFlowMark className="h-8 w-8 transition-transform duration-300 group-hover:scale-105" />
          <span className="font-serif text-[22px] font-semibold tracking-[0.04em] text-bone">
            Leather<span className="text-cognac-light">Flow</span>
          </span>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-stitched bg-charcoal/70 px-3.5 py-2 text-[12.5px] font-medium text-sand transition-colors hover:border-stitched-strong hover:text-bone"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Back to Home</span>
          <span className="sm:hidden">Home</span>
        </Link>
      </header>

      <main className="relative z-10 mx-auto flex w-full max-w-[780px] flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, ease: LUXURY_EASE }}
          className="luxury-card w-full rounded-[26px] p-6 sm:p-10"
        >
          <div className="mb-7">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-cognac-light">
              Global Trade Onboarding
            </p>
            <h1 className="mt-2 font-serif text-[32px] font-medium leading-tight text-bone sm:text-[40px]">
              Create your LeatherFlow account
            </h1>
            <p className="mt-1.5 text-[14px] text-sand">
              Already registered?{" "}
              <Link
                href="/login"
                className="text-cognac-light underline-offset-4 hover:underline"
              >
                Sign in here
              </Link>
            </p>
          </div>

          {/* Animated Buyer vs. Seller Role Switcher Cards */}
          <div className="mb-6">
            <p className="mb-2.5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-sand">
              Select Account Role
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(
                [
                  {
                    id: "buyer" as const,
                    title: "International Buyer",
                    desc: "Source bags, outerwear & accessories with live MOQ tiers.",
                    icon: ShoppingBag,
                  },
                  {
                    id: "seller" as const,
                    title: "Verified Seller / Tannery",
                    desc: "Publish HS-coded catalogs & fulfill global wholesale orders.",
                    icon: Store,
                  },
                ]
              ).map((option) => {
                const Icon = option.icon;
                const active = role === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => handleRoleSwitch(option.id)}
                    aria-pressed={active}
                    className={`relative flex flex-col items-start rounded-2xl border p-4 text-left transition-colors ${
                      active
                        ? "border-cognac-light bg-cognac/[0.12]"
                        : "border-stitched bg-obsidian/65 hover:border-stitched-strong"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="register-role-ring"
                        transition={{
                          type: "spring",
                          stiffness: 400,
                          damping: 32,
                        }}
                        className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-cognac-light/70"
                      />
                    )}
                    <div className="flex w-full items-center justify-between">
                      <span
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${
                          active
                            ? "border-cognac-light/60 bg-cognac/20 text-cognac-light"
                            : "border-stitched bg-charcoal text-sand"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      {active && (
                        <CheckCircle2 className="h-4 w-4 text-cognac-light" />
                      )}
                    </div>
                    <p className="mt-3 text-[14.5px] font-semibold text-bone">
                      {option.title}
                    </p>
                    <p className="mt-1 text-[12.5px] leading-[1.5] text-sand">
                      {option.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="stitch-divider mb-6" />

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-400/30 bg-red-950/35 px-4 py-3 text-[13px] text-red-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
                <span>{error}</span>
              </motion.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reg-name"
                  className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[0.14em] text-sand"
                >
                  Full Name
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Daniel Mercer"
                  className="w-full rounded-xl border border-stitched bg-obsidian/80 px-4 py-3 text-[14px] text-bone placeholder:text-sand-dim/70 outline-none transition-all focus:border-cognac-light focus:ring-2 focus:ring-cognac/25"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-email"
                  className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[0.14em] text-sand"
                >
                  Business Email
                </label>
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="buyer@company.com"
                  className="w-full rounded-xl border border-stitched bg-obsidian/80 px-4 py-3 text-[14px] text-bone placeholder:text-sand-dim/70 outline-none transition-all focus:border-cognac-light focus:ring-2 focus:ring-cognac/25"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="reg-company"
                className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[0.14em] text-sand"
              >
                {role === "seller"
                  ? "Tannery / Export Company Name *"
                  : "Company Name (Optional for B2B)"}
              </label>
              <input
                id="reg-company"
                type="text"
                required={role === "seller"}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder={
                  role === "seller"
                    ? "Kanpur Heritage Tannery Pvt. Ltd."
                    : "Mercer & Co. Goods"
                }
                className="w-full rounded-xl border border-stitched bg-obsidian/80 px-4 py-3 text-[14px] text-bone placeholder:text-sand-dim/70 outline-none transition-all focus:border-cognac-light focus:ring-2 focus:ring-cognac/25"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="reg-country"
                  className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[0.14em] text-sand"
                >
                  Country
                </label>
                <select
                  id="reg-country"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className="w-full rounded-xl border border-stitched bg-obsidian/90 px-4 py-3 text-[14px] text-bone outline-none transition-all focus:border-cognac-light focus:ring-2 focus:ring-cognac/25"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.code} className="bg-charcoal">
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="reg-currency"
                  className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[0.14em] text-sand"
                >
                  Preferred Currency
                </label>
                <select
                  id="reg-currency"
                  value={preferredCurrency}
                  onChange={(e) => setPreferredCurrency(e.target.value)}
                  className="w-full rounded-xl border border-stitched bg-obsidian/90 px-4 py-3 text-[14px] text-bone outline-none transition-all focus:border-cognac-light focus:ring-2 focus:ring-cognac/25"
                >
                  {CURRENCY_OPTIONS.map((cur) => (
                    <option key={cur} value={cur} className="bg-charcoal">
                      {cur}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="reg-password"
                  className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-sand"
                >
                  Password
                </label>
                <span
                  className={`font-mono text-[10px] ${
                    password.length === 0
                      ? "text-sand-dim"
                      : passwordStrong
                      ? "text-emerald-300"
                      : "text-amber-300"
                  }`}
                >
                  {password.length === 0
                    ? "Min 8 characters"
                    : passwordStrong
                    ? "Strong length"
                    : `${8 - password.length} more needed`}
                </span>
              </div>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a secure password"
                  className="w-full rounded-xl border border-stitched bg-obsidian/80 py-3 pl-4 pr-11 text-[14px] text-bone placeholder:text-sand-dim/70 outline-none transition-all focus:border-cognac-light focus:ring-2 focus:ring-cognac/25"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-sand transition-colors hover:text-bone"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="group mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-cognac-light via-cognac to-cognac-muted px-6 py-3.5 text-[14.5px] font-semibold text-obsidian shadow-[0_14px_36px_-14px_rgba(224,169,109,0.75)] transition-all duration-200 hover:brightness-105 disabled:opacity-65 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating account...
                </>
              ) : (
                <>
                  Create {role === "seller" ? "Seller" : "Buyer"} Account
                  <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                </>
              )}
            </button>
          </form>
        </motion.div>
      </main>
    </div>
  );
}
