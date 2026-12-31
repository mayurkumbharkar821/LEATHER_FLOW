"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";
import {
  AlertTriangle,
  Eye,
  PackagePlus,
  TrendingUp,
  TrendingDown,
  Minus,
  ShieldAlert,
  AlertCircle,
  Loader2,
  DollarSign,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SellerStudioTabs from "@/components/SellerStudioTabs";
import { useAuth } from "@/context/AuthContext";
import { useCurrency } from "@/context/CurrencyContext";
import {
  apiFetch,
  ApiError,
  ProductForecastDetail,
  RestockDashboard,
  SkuRestockItem,
  TrendDirection,
  UrgencyLevel,
} from "@/lib/api";

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function fmtUsd(val: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: val >= 1000 ? 0 : 2,
  }).format(val);
}

function UrgencyBadge({ level }: { level: UrgencyLevel }) {
  if (level === "critical") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-red-400/40 bg-red-950/45 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-red-200">
        <AlertTriangle className="h-3 w-3" />
        Critical
      </span>
    );
  }
  if (level === "warning") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-950/40 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-amber-200">
        <Eye className="h-3 w-3" />
        Watchlist
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-950/35 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-emerald-300">
      Healthy
    </span>
  );
}

function TrendPill({ direction }: { direction: TrendDirection }) {
  if (direction === "rising") {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-300">
        <TrendingUp className="h-3.5 w-3.5" />
        Rising
      </span>
    );
  }
  if (direction === "cooling") {
    return (
      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-amber-300">
        <TrendingDown className="h-3.5 w-3.5" />
        Cooling
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-sand">
      <Minus className="h-3.5 w-3.5" />
      Steady
    </span>
  );
}

export default function SellerForecastPage() {
  const { user, token, loading: authLoading } = useAuth();
  const { currency, formatConverted } = useCurrency();

  const [dashboard, setDashboard] = useState<RestockDashboard | null>(null);
  const [selectedSku, setSelectedSku] = useState<SkuRestockItem | null>(null);
  const [detail, setDetail] = useState<ProductForecastDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAuthorized = user && (user.role === "seller" || user.role === "admin");

  const loadDashboard = useCallback(async () => {
    if (!token || !isAuthorized) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<RestockDashboard>("/api/forecast/restock", {
        token,
      });
      setDashboard(res);
      if (res.items.length > 0) {
        setSelectedSku(res.items[0]);
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load demand forecast data."
      );
    } finally {
      setLoading(false);
    }
  }, [token, isAuthorized]);

  useEffect(() => {
    if (!authLoading) loadDashboard();
  }, [authLoading, loadDashboard]);

  useEffect(() => {
    if (!token || !selectedSku) return;
    let active = true;
    async function loadDetail() {
      setDetailLoading(true);
      try {
        const res = await apiFetch<ProductForecastDetail>(
          `/api/forecast/product/${selectedSku!.product_id}`,
          { token }
        );
        if (active) setDetail(res);
      } catch {
        // Keep last chart if transient error occurs
      } finally {
        if (active) setDetailLoading(false);
      }
    }
    loadDetail();
    return () => {
      active = false;
    };
  }, [token, selectedSku]);

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-clip bg-obsidian">
      <Navbar />
      <main className="relative flex-1 w-full">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[380px] bg-cognac-radial"
          aria-hidden="true"
        />

        <div className="relative mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 sm:py-14 lg:px-10">
          {authLoading ? (
            <div className="luxury-card h-[320px] animate-pulse rounded-[24px]" />
          ) : !isAuthorized ? (
            <div className="luxury-card mx-auto flex max-w-[580px] flex-col items-center rounded-[26px] px-6 py-16 text-center">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-stitched bg-obsidian text-cognac-light">
                <ShieldAlert className="h-6 w-6" />
              </span>
              <h1 className="mt-5 font-serif text-[34px] text-bone">
                Demand & Restock Restricted
              </h1>
              <p className="mt-2.5 text-[14.5px] leading-[1.65] text-sand">
                {user
                  ? `You are signed in as a ${user.role}. Switch to a verified seller or admin account to view SKU demand projections and restock recommendations.`
                  : "Sign in with a verified seller or admin account to access LeatherFlow's Demand & Restock planner."}
              </p>
              <Link
                href="/login"
                className="mt-7 rounded-full bg-gradient-to-r from-cognac-light to-cognac px-6 py-2.5 text-[14px] font-semibold text-obsidian"
              >
                Sign In as Seller
              </Link>
            </div>
          ) : (
            <>
              <SellerStudioTabs />

              <div className="mb-8">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cognac-light">
                  Inventory Planning & Production
                </p>
                <h1 className="mt-2 font-serif text-[36px] font-medium leading-[1.08] text-bone sm:text-[46px]">
                  Demand & Restock Forecast
                </h1>
                <p className="mt-1.5 max-w-[660px] text-[14px] text-sand">
                  Exponentially weighted velocity with dampened trend projection
                  targeting 45 days of tannery batch cover (rounded to multiples
                  of 5 units).
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-6 flex items-start gap-2.5 rounded-xl border border-red-400/30 bg-red-950/35 px-4 py-3 text-[13px] text-red-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {loading || !dashboard ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[1, 2, 3, 4].map((k) => (
                      <div
                        key={k}
                        className="luxury-card h-[135px] animate-pulse rounded-[22px]"
                      />
                    ))}
                  </div>
                  <div className="luxury-card h-[320px] animate-pulse rounded-[22px]" />
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Top 4 KPI Cards */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      {
                        label: "Critical Restock SKUs",
                        value: String(dashboard.critical_count),
                        sub: "< 14 days cover or < 15 units",
                        badge: "Urgent",
                        accent: "text-red-300",
                        icon: AlertTriangle,
                      },
                      {
                        label: "Watchlist SKUs",
                        value: String(dashboard.warning_count),
                        sub: "< 30 days cover or < 35 units",
                        badge: "Monitor",
                        accent: "text-amber-300",
                        icon: Eye,
                      },
                      {
                        label: "Recommended Batch Units",
                        value: dashboard.total_recommended_units.toLocaleString(),
                        sub: "Rounded to 5-unit tannery lots",
                        badge: "45d Cover",
                        accent: "text-cognac-light",
                        icon: PackagePlus,
                      },
                      {
                        label: "Projected 30-Day Value",
                        value: fmtUsd(dashboard.projected_30d_revenue_usd),
                        sub:
                          currency !== "USD"
                            ? `${formatConverted(dashboard.projected_30d_revenue_usd, 0)} (${currency})`
                            : "At base export list price",
                        badge: "30D Run-Rate",
                        accent: "text-emerald-300",
                        icon: DollarSign,
                      },
                    ].map((kpi, idx) => {
                      const Icon = kpi.icon;
                      return (
                        <motion.div
                          key={kpi.label}
                          initial={{ opacity: 0, y: 16 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.5,
                            delay: idx * 0.06,
                            ease: LUXURY_EASE,
                          }}
                          className="luxury-card rounded-[22px] p-5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border border-stitched bg-obsidian ${kpi.accent}`}
                            >
                              <Icon className="h-4 w-4" />
                            </span>
                            <span className="rounded-full border border-stitched bg-obsidian/70 px-2.5 py-0.5 font-mono text-[10px] text-sand">
                              {kpi.badge}
                            </span>
                          </div>
                          <p className="mt-4 font-mono text-[10.5px] uppercase tracking-[0.14em] text-sand-dim">
                            {kpi.label}
                          </p>
                          <p className="mt-1 font-mono text-[28px] font-semibold leading-none text-bone tabular-nums">
                            {kpi.value}
                          </p>
                          <p className="mt-2 truncate font-mono text-[11px] text-sand">
                            {kpi.sub}
                          </p>
                        </motion.div>
                      );
                    })}
                  </div>

                  {/* Interactive SKU Demand Projection Chart */}
                  <div className="luxury-card rounded-[22px] p-5 sm:p-6">
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-cognac-light">
                          6-Week Actual · 4-Week Projected
                        </p>
                        <h2 className="mt-1 font-serif text-[26px] text-bone">
                          {selectedSku
                            ? `${selectedSku.name} (${selectedSku.sku})`
                            : "Select a SKU below"}
                        </h2>
                      </div>
                      <div className="flex items-center gap-4 font-mono text-[11px] text-sand">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-[2px] w-5 bg-bone" />
                          Actual Units
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-0 w-5 border-t-2 border-dashed border-cognac-light" />
                          Forecast
                        </span>
                        {detailLoading && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-cognac-light" />
                        )}
                      </div>
                    </div>

                    {!detail || detail.series.length === 0 ? (
                      <div className="flex h-[260px] items-center justify-center text-[13.5px] text-sand-dim">
                        No historical sales series available.
                      </div>
                    ) : (
                      <div className="h-[270px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart
                            data={detail.series}
                            margin={{ top: 10, right: 16, left: 0, bottom: 0 }}
                          >
                            <CartesianGrid
                              strokeDasharray="3 3"
                              stroke="rgba(212,163,115,0.12)"
                              vertical={false}
                            />
                            <XAxis
                              dataKey="week_label"
                              stroke="#7D736A"
                              tick={{ fontSize: 11, fill: "#A69B92" }}
                            />
                            <YAxis
                              stroke="#7D736A"
                              tick={{ fontSize: 11, fill: "#A69B92" }}
                              allowDecimals={false}
                            />
                            <ReferenceLine
                              x="W0"
                              stroke="rgba(224,169,109,0.45)"
                              strokeDasharray="4 4"
                            />
                            <Tooltip
                              content={({ active, payload, label }) => {
                                if (!active || !payload?.length) return null;
                                const pt = payload[0]
                                  .payload as ProductForecastDetail["series"][0];
                                return (
                                  <div className="rounded-xl border border-stitched-strong bg-charcoal/95 px-3.5 py-2.5 text-[12px] shadow-2xl">
                                    <p className="font-mono text-[10.5px] text-cognac-light">
                                      {label} · {pt.week_start}
                                    </p>
                                    {pt.actual_units !== null && (
                                      <p className="mt-1 font-mono text-bone">
                                        Actual: {pt.actual_units} units
                                      </p>
                                    )}
                                    {pt.forecast_units !== null && (
                                      <p className="mt-0.5 font-mono text-cognac-light">
                                        Forecast: {pt.forecast_units} units
                                      </p>
                                    )}
                                  </div>
                                );
                              }}
                            />
                            <Line
                              type="monotone"
                              dataKey="actual_units"
                              stroke="#F5F0EB"
                              strokeWidth={2.5}
                              dot={{ r: 3.5, fill: "#F5F0EB" }}
                              activeDot={{ r: 5 }}
                              connectNulls={false}
                            />
                            <Line
                              type="monotone"
                              dataKey="forecast_units"
                              stroke="#E0A96D"
                              strokeWidth={2.5}
                              strokeDasharray="6 5"
                              dot={{ r: 3.5, fill: "#E0A96D" }}
                              activeDot={{ r: 5 }}
                              connectNulls={false}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>

                  {/* Restock Priority Table */}
                  <div className="luxury-card overflow-hidden rounded-[22px] p-5 sm:p-6">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-serif text-[25px] text-bone">
                          SKU Restock Priority Queue
                        </h2>
                        <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-sand-dim">
                          Click any row to inspect its 10-week demand curve
                        </p>
                      </div>
                      <span className="font-mono text-[11px] text-sand-dim">
                        {dashboard.items.length} active SKUs
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[820px] text-left text-[13px]">
                        <thead>
                          <tr className="border-b border-stitched font-mono text-[10px] uppercase tracking-[0.12em] text-sand-dim">
                            <th className="py-2.5 pr-3">SKU / Product</th>
                            <th className="py-2.5 px-3">Urgency</th>
                            <th className="py-2.5 px-3 text-right">Stock</th>
                            <th className="py-2.5 px-3 text-right">Sold 30D</th>
                            <th className="py-2.5 px-3 text-right">
                              Vel. / Day
                            </th>
                            <th className="py-2.5 px-3 text-right">
                              Days Left
                            </th>
                            <th className="py-2.5 px-3 text-right">
                              Forecast 30D
                            </th>
                            <th className="py-2.5 px-3 text-right">
                              Restock Batch
                            </th>
                            <th className="py-2.5 pl-3 text-right">Trend</th>
                          </tr>
                        </thead>
                        <tbody>
                          {dashboard.items.map((item) => {
                            const selected =
                              selectedSku?.product_id === item.product_id;
                            return (
                              <tr
                                key={item.product_id}
                                onClick={() => setSelectedSku(item)}
                                className={`cursor-pointer border-b border-[rgba(212,163,115,0.08)] last:border-b-0 transition-colors ${
                                  selected
                                    ? "bg-cognac/[0.14]"
                                    : "hover:bg-charcoal-elevated/55"
                                }`}
                              >
                                <td className="py-3 pr-3">
                                  <p className="font-medium text-bone">
                                    {item.name}
                                  </p>
                                  <p className="font-mono text-[10.5px] text-sand-dim">
                                    {item.sku} · HS {item.hs_code}
                                  </p>
                                </td>
                                <td className="py-3 px-3">
                                  <UrgencyBadge level={item.urgency_level} />
                                </td>
                                <td className="py-3 px-3 text-right font-mono text-bone tabular-nums">
                                  {item.current_stock}
                                </td>
                                <td className="py-3 px-3 text-right font-mono text-sand tabular-nums">
                                  {item.sold_last_30d}
                                </td>
                                <td className="py-3 px-3 text-right font-mono text-sand tabular-nums">
                                  {item.daily_velocity.toFixed(2)}
                                </td>
                                <td className="py-3 px-3 text-right font-mono text-bone tabular-nums">
                                  {item.days_of_stock_left !== null
                                    ? `${item.days_of_stock_left}d`
                                    : "∞"}
                                </td>
                                <td className="py-3 px-3 text-right font-mono text-cognac-light tabular-nums">
                                  {item.forecast_30d_units}
                                </td>
                                <td className="py-3 px-3 text-right font-mono font-semibold text-bone tabular-nums">
                                  {item.recommended_restock_qty > 0
                                    ? `+${item.recommended_restock_qty} pcs`
                                    : "—"}
                                </td>
                                <td className="py-3 pl-3 text-right">
                                  <TrendPill direction={item.trend_direction} />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
