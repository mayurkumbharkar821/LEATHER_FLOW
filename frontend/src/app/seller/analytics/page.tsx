"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  Download,
  TrendingUp,
  Package,
  Globe2,
  ShieldCheck,
  ShieldAlert,
  AlertCircle,
  Loader2,
  AlertTriangle,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SellerStudioTabs from "@/components/SellerStudioTabs";
import { useAuth } from "@/context/AuthContext";
import { useCurrency } from "@/context/CurrencyContext";
import {
  API_BASE_URL,
  AnalyticsDashboard,
  apiFetch,
  ApiError,
} from "@/lib/api";

const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const TIMEFRAMES: { label: string; days: number | null }[] = [
  { label: "30D", days: 30 },
  { label: "60D", days: 60 },
  { label: "90D", days: 90 },
  { label: "All Time", days: null },
];

const CUSTOMS_COLORS: Record<string, string> = {
  cleared: "#6EE7B7",
  in_customs: "#E0A96D",
  awaiting_clearance: "#A69B92",
  held: "#F87171",
};

function fmtUsd(val: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: val >= 1000 ? 0 : 2,
  }).format(val);
}

function fmtShortDate(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00`);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function fmtStatusLabel(status: string): string {
  return status
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

interface ChartTooltipEntry {
  name?: string;
  value?: number;
  color?: string;
  payload?: Record<string, unknown>;
}

function DarkTooltip({
  active,
  payload,
  label,
  formatter,
}: {
  active?: boolean;
  payload?: ChartTooltipEntry[];
  label?: string;
  formatter?: (value: number, name: string) => string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-stitched-strong bg-charcoal/95 px-3.5 py-2.5 text-[12px] shadow-2xl backdrop-blur-md">
      {label && (
        <p className="mb-1.5 font-mono text-[10.5px] uppercase tracking-[0.12em] text-cognac-light">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-sand">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color || "#E0A96D" }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-bone tabular-nums">
              {formatter
                ? formatter(Number(entry.value ?? 0), entry.name || "")
                : fmtUsd(Number(entry.value ?? 0))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SellerAnalyticsPage() {
  const { user, token, loading: authLoading } = useAuth();
  const { currency, formatConverted } = useCurrency();

  const [selectedDays, setSelectedDays] = useState<number | null>(90);
  const [data, setData] = useState<AnalyticsDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  const isAuthorized = user && (user.role === "seller" || user.role === "admin");

  const loadDashboard = useCallback(async () => {
    if (!token || !isAuthorized) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const qs = selectedDays ? `?days=${selectedDays}` : "";
      const res = await apiFetch<AnalyticsDashboard>(
        `/api/analytics/dashboard${qs}`,
        { token }
      );
      setData(res);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load export analytics."
      );
    } finally {
      setLoading(false);
    }
  }, [token, isAuthorized, selectedDays]);

  useEffect(() => {
    if (!authLoading) loadDashboard();
  }, [authLoading, loadDashboard]);

  const handleDownloadCsv = async () => {
    if (!token) return;
    setDownloading(true);
    setError(null);
    try {
      const qs = selectedDays ? `?days=${selectedDays}` : "";
      const resp = await fetch(`${API_BASE_URL}/api/analytics/export-csv${qs}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) {
        throw new Error(`Export failed with status ${resp.status}.`);
      }
      const blob = await resp.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "leatherflow_export_report.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to download CSV report."
      );
    } finally {
      setDownloading(false);
    }
  };

  const trendChartData = (data?.revenue_trend || []).map((p) => ({
    ...p,
    label: fmtShortDate(p.period_date),
  }));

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
            <div className="luxury-card h-[340px] animate-pulse rounded-[24px]" />
          ) : !isAuthorized ? (
            <div className="luxury-card mx-auto flex max-w-[580px] flex-col items-center rounded-[26px] px-6 py-16 text-center">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-stitched bg-obsidian text-cognac-light">
                <ShieldAlert className="h-6 w-6" />
              </span>
              <h1 className="mt-5 font-serif text-[34px] text-bone">
                Export Analytics Restricted
              </h1>
              <p className="mt-2.5 text-[14.5px] leading-[1.65] text-sand">
                {user
                  ? `You are signed in as a ${user.role}. Sign in with a verified seller or admin account to view export revenue, destination breakdowns, and customs metrics.`
                  : "Sign in with a verified seller or admin account to access LeatherFlow's Export Analytics dashboard."}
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

              {/* Top Bar */}
              <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cognac-light">
                    Business Intelligence
                  </p>
                  <h1 className="mt-2 font-serif text-[36px] font-medium leading-[1.08] text-bone sm:text-[46px]">
                    Export Analytics
                  </h1>
                  <p className="mt-1.5 text-[14px] text-sand">
                    {user.role === "admin"
                      ? "Platform-wide export performance"
                      : user.company_name || user.full_name}{" "}
                    · Cancelled orders excluded from revenue
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {/* Timeframe Selector */}
                  <div
                    className="inline-flex items-center rounded-full border border-stitched bg-charcoal/90 p-1"
                    role="group"
                    aria-label="Analytics timeframe"
                  >
                    {TIMEFRAMES.map((tf) => {
                      const active = selectedDays === tf.days;
                      return (
                        <button
                          key={tf.label}
                          type="button"
                          onClick={() => setSelectedDays(tf.days)}
                          className={`relative rounded-full px-3.5 py-1.5 font-mono text-[11px] font-medium transition-colors ${
                            active
                              ? "text-obsidian"
                              : "text-sand hover:text-bone"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="analytics-timeframe-pill"
                              transition={{
                                type: "spring",
                                stiffness: 440,
                                damping: 32,
                              }}
                              className="absolute inset-0 rounded-full bg-gradient-to-r from-cognac-light to-cognac"
                            />
                          )}
                          <span className="relative z-10">{tf.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Download CSV Button */}
                  <button
                    type="button"
                    disabled={downloading}
                    onClick={handleDownloadCsv}
                    className="inline-flex items-center gap-2 rounded-full border border-stitched-strong bg-charcoal-elevated px-4 py-2 text-[13px] font-medium text-cognac-light transition-colors hover:bg-cognac/20 disabled:opacity-60"
                  >
                    {downloading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Download className="h-4 w-4" />
                    )}
                    Download CSV Report
                  </button>
                </div>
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

              {loading || !data ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[1, 2, 3, 4].map((k) => (
                      <div
                        key={k}
                        className="luxury-card h-[140px] animate-pulse rounded-[22px]"
                      />
                    ))}
                  </div>
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    <div className="luxury-card h-[340px] animate-pulse rounded-[22px]" />
                    <div className="luxury-card h-[340px] animate-pulse rounded-[22px]" />
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* ROW 1: 4 Animated KPI Metric Cards */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      {
                        label: "Total Export Revenue",
                        value: fmtUsd(data.overview.total_revenue_usd),
                        sub:
                          currency !== "USD"
                            ? `${formatConverted(data.overview.total_revenue_usd, 0)} (${currency})`
                            : `${fmtUsd(data.overview.b2b_revenue_usd)} wholesale`,
                        badge: `${data.overview.b2b_revenue_share_pct.toFixed(1)}% B2B`,
                        icon: TrendingUp,
                      },
                      {
                        label: "Average Order Value",
                        value: fmtUsd(data.overview.avg_order_value_usd),
                        sub: `${data.overview.b2b_orders} B2B · ${data.overview.b2c_orders} B2C orders`,
                        badge: `${data.overview.total_orders} orders`,
                        icon: Package,
                      },
                      {
                        label: "Total Units Exported",
                        value: data.overview.total_units_sold.toLocaleString(),
                        sub: `Across ${data.overview.active_markets_count} destination markets`,
                        badge: `${data.overview.active_markets_count} lanes`,
                        icon: Globe2,
                      },
                      {
                        label: "Customs Clearance Rate",
                        value: `${data.overview.customs_clearance_rate_pct.toFixed(1)}%`,
                        sub: `Freight ${fmtUsd(data.overview.total_freight_usd)} · Duty ${fmtUsd(data.overview.total_duty_usd)}`,
                        badge: "Verified",
                        icon: ShieldCheck,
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
                            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-stitched bg-obsidian text-cognac-light">
                              <Icon className="h-4 w-4" />
                            </span>
                            <span className="rounded-full border border-cognac-light/35 bg-cognac/15 px-2.5 py-0.5 font-mono text-[10px] font-medium text-cognac-light">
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

                  {/* ROW 2: Revenue Trend & Destination Markets */}
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {/* B2B vs B2C AreaChart */}
                    <div className="luxury-card rounded-[22px] p-5 sm:p-6">
                      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="font-serif text-[25px] text-bone">
                            B2B vs. B2C Revenue Trend
                          </h2>
                          <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-sand-dim">
                            Weekly aggregation (USD)
                          </p>
                        </div>
                        <div className="flex items-center gap-3 font-mono text-[10.5px] text-sand">
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-full bg-cognac-light" />
                            B2B
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <span className="h-2.5 w-2.5 rounded-full bg-sand" />
                            B2C
                          </span>
                        </div>
                      </div>

                      {trendChartData.length === 0 ? (
                        <div className="flex h-[260px] items-center justify-center text-[13.5px] text-sand-dim">
                          No orders recorded in this timeframe.
                        </div>
                      ) : (
                        <div className="h-[260px] w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <AreaChart
                              data={trendChartData}
                              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                            >
                              <defs>
                                <linearGradient
                                  id="gradB2B"
                                  x1="0"
                                  y1="0"
                                  x2="0"
                                  y2="1"
                                >
                                  <stop
                                    offset="5%"
                                    stopColor="#C88A4B"
                                    stopOpacity={0.55}
                                  />
                                  <stop
                                    offset="95%"
                                    stopColor="#C88A4B"
                                    stopOpacity={0.04}
                                  />
                                </linearGradient>
                                <linearGradient
                                  id="gradB2C"
                                  x1="0"
                                  y1="0"
                                  x2="0"
                                  y2="1"
                                >
                                  <stop
                                    offset="5%"
                                    stopColor="#A69B92"
                                    stopOpacity={0.45}
                                  />
                                  <stop
                                    offset="95%"
                                    stopColor="#A69B92"
                                    stopOpacity={0.04}
                                  />
                                </linearGradient>
                              </defs>
                              <CartesianGrid
                                strokeDasharray="3 3"
                                stroke="rgba(212,163,115,0.12)"
                                vertical={false}
                              />
                              <XAxis
                                dataKey="label"
                                stroke="#7D736A"
                                tick={{ fontSize: 11, fill: "#A69B92" }}
                              />
                              <YAxis
                                stroke="#7D736A"
                                tick={{ fontSize: 11, fill: "#A69B92" }}
                                tickFormatter={(v) =>
                                  `$${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`
                                }
                              />
                              <Tooltip content={<DarkTooltip />} />
                              <Area
                                type="monotone"
                                dataKey="b2b_revenue_usd"
                                name="B2B Wholesale"
                                stackId="1"
                                stroke="#E0A96D"
                                strokeWidth={2}
                                fill="url(#gradB2B)"
                              />
                              <Area
                                type="monotone"
                                dataKey="b2c_revenue_usd"
                                name="B2C Retail"
                                stackId="1"
                                stroke="#A69B92"
                                strokeWidth={1.8}
                                fill="url(#gradB2C)"
                              />
                            </AreaChart>
                          </ResponsiveContainer>
                        </div>
                      )}
                    </div>

                    {/* Revenue by Destination Market BarChart */}
                    <div className="luxury-card rounded-[22px] p-5 sm:p-6">
                      <div className="mb-5">
                        <h2 className="font-serif text-[25px] text-bone">
                          Revenue by Destination Market
                        </h2>
                        <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-sand-dim">
                          USD product revenue & landed markup %
                        </p>
                      </div>

                      {data.countries.length === 0 ? (
                        <div className="flex h-[260px] items-center justify-center text-[13.5px] text-sand-dim">
                          No country export data available.
                        </div>
                      ) : (
                        <div className="h-[260px] w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                              data={data.countries}
                              margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                            >
                              <CartesianGrid
                                strokeDasharray="3 3"
                                stroke="rgba(212,163,115,0.12)"
                                vertical={false}
                              />
                              <XAxis
                                dataKey="country_code"
                                stroke="#7D736A"
                                tick={{ fontSize: 12, fill: "#F5F0EB" }}
                              />
                              <YAxis
                                stroke="#7D736A"
                                tick={{ fontSize: 11, fill: "#A69B92" }}
                                tickFormatter={(v) =>
                                  `$${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`
                                }
                              />
                              <Tooltip
                                cursor={{ fill: "rgba(224,169,109,0.08)" }}
                                content={({ active, payload }) => {
                                  if (!active || !payload?.length) return null;
                                  const row = payload[0]
                                    .payload as AnalyticsDashboard["countries"][0];
                                  return (
                                    <div className="rounded-xl border border-stitched-strong bg-charcoal/95 px-3.5 py-2.5 text-[12px] shadow-2xl">
                                      <p className="font-mono text-[11px] font-semibold text-cognac-light">
                                        IN → {row.country_code}
                                      </p>
                                      <p className="mt-1 font-mono text-bone tabular-nums">
                                        {fmtUsd(row.total_revenue_usd)}
                                      </p>
                                      <p className="mt-0.5 text-sand">
                                        {row.order_count} orders ·{" "}
                                        {row.total_units} units
                                      </p>
                                      <p className="font-mono text-[11px] text-emerald-300">
                                        Avg markup:{" "}
                                        {row.effective_landed_markup_pct.toFixed(
                                          1
                                        )}
                                        %
                                      </p>
                                    </div>
                                  );
                                }}
                              />
                              <Bar
                                dataKey="total_revenue_usd"
                                name="Revenue"
                                fill="#C88A4B"
                                radius={[8, 8, 0, 0]}
                                maxBarSize={56}
                              />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* ROW 3: Customs Donut + Carriers & Top SKUs */}
                  <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                    {/* Customs & Logistics */}
                    <div className="luxury-card rounded-[22px] p-5 sm:p-6 lg:col-span-5">
                      <h2 className="font-serif text-[25px] text-bone">
                        Customs & Carrier Logistics
                      </h2>
                      <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-sand-dim">
                        Shipment clearance distribution
                      </p>

                      {data.customs_funnel.length === 0 ? (
                        <div className="flex h-[220px] items-center justify-center text-[13.5px] text-sand-dim">
                          No shipments recorded yet.
                        </div>
                      ) : (
                        <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
                          <div className="h-[190px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie
                                  data={data.customs_funnel}
                                  dataKey="shipment_count"
                                  nameKey="customs_status"
                                  innerRadius={48}
                                  outerRadius={76}
                                  paddingAngle={3}
                                  stroke="none"
                                >
                                  {data.customs_funnel.map((entry) => (
                                    <Cell
                                      key={entry.customs_status}
                                      fill={
                                        CUSTOMS_COLORS[entry.customs_status] ||
                                        "#C88A4B"
                                      }
                                    />
                                  ))}
                                </Pie>
                                <Tooltip
                                  content={({ active, payload }) => {
                                    if (!active || !payload?.length)
                                      return null;
                                    const item = payload[0]
                                      .payload as AnalyticsDashboard["customs_funnel"][0];
                                    return (
                                      <div className="rounded-xl border border-stitched-strong bg-charcoal/95 px-3 py-2 text-[12px]">
                                        <p className="text-bone font-medium">
                                          {fmtStatusLabel(item.customs_status)}
                                        </p>
                                        <p className="font-mono text-cognac-light">
                                          {item.shipment_count} (
                                          {item.share_pct.toFixed(1)}%)
                                        </p>
                                      </div>
                                    );
                                  }}
                                />
                              </PieChart>
                            </ResponsiveContainer>
                          </div>

                          <div className="space-y-2.5">
                            {data.customs_funnel.map((item) => (
                              <div
                                key={item.customs_status}
                                className="flex items-center justify-between gap-2 text-[12.5px]"
                              >
                                <span className="inline-flex items-center gap-2 text-sand">
                                  <span
                                    className="h-2.5 w-2.5 rounded-full"
                                    style={{
                                      backgroundColor:
                                        CUSTOMS_COLORS[item.customs_status] ||
                                        "#C88A4B",
                                    }}
                                  />
                                  {fmtStatusLabel(item.customs_status)}
                                </span>
                                <span className="font-mono text-bone tabular-nums">
                                  {item.shipment_count}{" "}
                                  <span className="text-sand-dim">
                                    ({item.share_pct.toFixed(0)}%)
                                  </span>
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Carrier Volume Mini-Table */}
                      {data.carrier_performance.length > 0 && (
                        <div className="mt-5 border-t border-stitched pt-4">
                          <p className="mb-2.5 font-mono text-[10px] uppercase tracking-[0.14em] text-sand-dim">
                            Carrier Volume
                          </p>
                          <div className="space-y-2">
                            {data.carrier_performance.map((c) => (
                              <div
                                key={c.carrier}
                                className="flex items-center justify-between rounded-xl border border-[rgba(212,163,115,0.1)] bg-obsidian/65 px-3 py-2 font-mono text-[11.5px]"
                              >
                                <span className="text-bone">{c.carrier}</span>
                                <span className="text-sand-dim tabular-nums">
                                  {c.shipment_count} ship ·{" "}
                                  {c.total_weight_kg.toFixed(1)} kg ·{" "}
                                  <span className="text-emerald-300">
                                    {c.cleared_count} cleared
                                  </span>
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Top Performing SKUs Table */}
                    <div className="luxury-card overflow-hidden rounded-[22px] p-5 sm:p-6 lg:col-span-7">
                      <div className="mb-4">
                        <h2 className="font-serif text-[25px] text-bone">
                          Top Performing SKUs
                        </h2>
                        <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-sand-dim">
                          Revenue leaders & inventory threshold alerts (&lt;25
                          pcs)
                        </p>
                      </div>

                      {data.top_products.length === 0 ? (
                        <div className="flex h-[220px] items-center justify-center text-[13.5px] text-sand-dim">
                          No product sales recorded in this period.
                        </div>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full min-w-[560px] text-left text-[13px]">
                            <thead>
                              <tr className="border-b border-stitched font-mono text-[10px] uppercase tracking-[0.12em] text-sand-dim">
                                <th className="py-2.5 pr-3">SKU / Product</th>
                                <th className="py-2.5 px-3">HS Code</th>
                                <th className="py-2.5 px-3 text-right">Units</th>
                                <th className="py-2.5 px-3 text-right">
                                  Revenue
                                </th>
                                <th className="py-2.5 pl-3 text-right">Stock</th>
                              </tr>
                            </thead>
                            <tbody>
                              {data.top_products.map((p) => (
                                <tr
                                  key={p.product_id}
                                  className="border-b border-[rgba(212,163,115,0.08)] last:border-b-0"
                                >
                                  <td className="py-3 pr-3">
                                    <Link
                                      href={`/catalog/${p.product_id}`}
                                      className="font-medium text-bone hover:text-cognac-light"
                                    >
                                      {p.name}
                                    </Link>
                                    <p className="font-mono text-[10.5px] text-sand-dim">
                                      {p.sku} · {p.category}
                                    </p>
                                  </td>
                                  <td className="py-3 px-3 font-mono text-[11.5px] text-cognac-light">
                                    {p.hs_code}
                                  </td>
                                  <td className="py-3 px-3 text-right font-mono text-bone tabular-nums">
                                    {p.units_sold}
                                  </td>
                                  <td className="py-3 px-3 text-right font-mono font-semibold text-bone tabular-nums">
                                    {fmtUsd(p.revenue_usd)}
                                  </td>
                                  <td className="py-3 pl-3 text-right">
                                    {p.low_stock_alert ? (
                                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-950/40 px-2.5 py-0.5 font-mono text-[10px] text-amber-200">
                                        <AlertTriangle className="h-3 w-3" />
                                        Low ({p.stock_qty})
                                      </span>
                                    ) : (
                                      <span className="font-mono text-[11.5px] text-sand tabular-nums">
                                        {p.stock_qty} pcs
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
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
