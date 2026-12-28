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
  ShieldCheck,
  Store,
  ShoppingBag,
  AlertCircle,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import { LeatherFlowMark } from "@/components/LeatherFlowMark";

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fillDemo = (role: "buyer" | "seller") => {
    setError(null);
    if (role === "buyer") {
      setEmail("buying@mercerandco.com");
    } else {
      setEmail("exports@kanpurheritage.in");
    }
    setPassword("Leather@123");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login({ email: email.trim(), password });
      router.push("/");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Something went wrong while signing in. Please try again.");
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

      {/* Top minimal nav */}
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

      <main className="relative z-10 mx-auto flex w-full max-w-[1080px] flex-1 items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, ease: LUXURY_EASE }}
          className="luxury-card grid w-full grid-cols-1 overflow-hidden rounded-[26px] lg:grid-cols-12"
        >
          {/* Left Editorial Showcase Panel */}
          <div className="relative hidden flex-col justify-between border-r border-stitched bg-gradient-to-br from-[#231811] via-[#15100D] to-[#0B0908] p-10 lg:col-span-5 lg:flex">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-stitched bg-obsidian/70 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-cognac-light">
                <ShieldCheck className="h-3.5 w-3.5" />
                Trade Portal Access
              </span>
              <h1 className="mt-6 font-serif text-[40px] font-medium leading-[1.06] text-bone">
                Welcome back to{" "}
                <span className="italic text-cognac-light">global trade.</span>
              </h1>
              <p className="mt-4 text-[14.5px] leading-[1.7] text-sand">
                Access negotiated MOQ tier pricing, manage HS-coded export
                catalogs, and track cross-border consignments in real time.
              </p>
            </div>

            <div className="space-y-3 border-t border-stitched pt-6">
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="text-sand-dim">Active Export Corridors</span>
                <span className="text-cognac-light">US · DE · GB · AE · AU</span>
              </div>
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="text-sand-dim">Session Security</span>
                <span className="text-bone">JWT Bearer · HS256</span>
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="p-6 sm:p-10 lg:col-span-7">
            <div className="mb-7">
              <p className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-cognac-light">
                Member Sign In
              </p>
              <h2 className="mt-2 font-serif text-[32px] font-medium leading-tight text-bone sm:text-[36px]">
                Sign in to LeatherFlow
              </h2>
              <p className="mt-1.5 text-[14px] text-sand">
                New to the platform?{" "}
                <Link
                  href="/register"
                  className="text-cognac-light underline-offset-4 hover:underline"
                >
                  Create an export account
                </Link>
              </p>
            </div>

            {/* One-Click Demo Autofill Buttons */}
            <div className="mb-6">
              <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-sand-dim">
                Quick Demo Credentials
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => fillDemo("buyer")}
                  className="flex items-center justify-center gap-2 rounded-xl border border-stitched bg-obsidian/70 px-3.5 py-2.5 text-[13px] font-medium text-bone transition-all hover:border-stitched-strong hover:bg-charcoal-elevated"
                >
                  <ShoppingBag className="h-3.5 w-3.5 text-cognac-light" />
                  Demo Buyer
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo("seller")}
                  className="flex items-center justify-center gap-2 rounded-xl border border-stitched bg-obsidian/70 px-3.5 py-2.5 text-[13px] font-medium text-bone transition-all hover:border-stitched-strong hover:bg-charcoal-elevated"
                >
                  <Store className="h-3.5 w-3.5 text-cognac-light" />
                  Demo Seller
                </button>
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
              <div>
                <label
                  htmlFor="login-email"
                  className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[0.14em] text-sand"
                >
                  Business Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full rounded-xl border border-stitched bg-obsidian/80 px-4 py-3 text-[14.5px] text-bone placeholder:text-sand-dim/70 outline-none transition-all focus:border-cognac-light focus:ring-2 focus:ring-cognac/25"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[0.14em] text-sand"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-stitched bg-obsidian/80 py-3 pl-4 pr-11 text-[14.5px] text-bone placeholder:text-sand-dim/70 outline-none transition-all focus:border-cognac-light focus:ring-2 focus:ring-cognac/25"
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
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign In
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                  </>
                )}
              </button>
            </form>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
