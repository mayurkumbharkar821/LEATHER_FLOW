"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronDown,
  Package,
  Truck,
  CheckCircle2,
  AlertCircle,
  Clock,
  ShieldAlert,
  Briefcase,
  FileDown,
  Loader2,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/context/AuthContext";
import { useCurrency } from "@/context/CurrencyContext";
import {
  apiFetch,
  CustomsStatus,
  downloadCommercialInvoicePdf,
  OrderRecord,
} from "@/lib/api";

const CUSTOMS_STEPS: { id: CustomsStatus; label: string }[] = [
  { id: "awaiting_clearance", label: "Awaiting Clearance" },
  { id: "in_customs", label: "In Customs" },
  { id: "cleared", label: "Cleared" },
];

function CustomsProgress({ status }: { status: CustomsStatus }) {
  if (status === "held") {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-red-400/40 bg-red-950/35 px-3 py-1 font-mono text-[10.5px] text-red-200">
        <AlertCircle className="h-3.5 w-3.5" />
        Customs Hold — Action Required
      </div>
    );
  }

  const activeIdx = CUSTOMS_STEPS.findIndex((s) => s.id === status);
  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      {CUSTOMS_STEPS.map((step, idx) => {
        const done = idx <= activeIdx;
        return (
          <React.Fragment key={step.id}>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10px] ${
                done
                  ? "border-cognac-light/60 bg-cognac/20 text-cognac-light"
                  : "border-stitched bg-obsidian/60 text-sand-dim"
              }`}
            >
              {done ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : (
                <Clock className="h-3 w-3" />
              )}
              {step.label}
            </span>
            {idx < CUSTOMS_STEPS.length - 1 && (
              <span
                className={`hidden h-[1px] w-5 sm:inline-block ${
                  idx < activeIdx
                    ? "bg-cognac-light"
                    : "bg-[rgba(212,163,115,0.2)]"
                }`}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

export default function BuyerOrdersPage() {
  const { user, token, loading: authLoading } = useAuth();
  const { formatLocal } = useCurrency();

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const handleDownloadInvoice = async (orderId: string) => {
    if (!token) return;
    setDownloadingId(orderId);
    setError(null);
    try {
      await downloadCommercialInvoicePdf(orderId, token);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to download commercial invoice PDF."
      );
    } finally {
      setDownloadingId(null);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!token) {
      setLoading(false);
      return;
    }

    let active = true;
    async function loadOrders() {
      setLoading(true);
      setError(null);
      try {
        const data = await apiFetch<OrderRecord[]>("/api/orders/my", { token });
        if (active) {
          setOrders(data);
          if (data.length > 0) setExpandedId(data[0].id);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load your orders."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadOrders();
    return () => {
      active = false;
    };
  }, [token, authLoading]);

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-clip bg-obsidian">
      <Navbar />
      <main className="relative flex-1 w-full">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[360px] bg-cognac-radial"
          aria-hidden="true"
        />

        <div className="relative mx-auto w-full max-w-[1280px] px-4 py-10 sm:px-6 sm:py-14 lg:px-10">
          {authLoading ? (
            <div className="luxury-card h-[300px] animate-pulse rounded-[24px]" />
          ) : !user ? (
            <div className="luxury-card mx-auto flex max-w-[560px] flex-col items-center rounded-[26px] px-6 py-16 text-center">
              <ShieldAlert className="h-10 w-10 text-cognac-light" />
              <h1 className="mt-4 font-serif text-[32px] text-bone">
                Sign in to view your orders
              </h1>
              <p className="mt-2 text-[14px] text-sand">
                Track landed costs, locked FX rates, and customs clearance
                milestones for every export order.
              </p>
              <Link
                href="/login"
                className="mt-6 rounded-full bg-gradient-to-r from-cognac-light to-cognac px-6 py-2.5 text-[14px] font-semibold text-obsidian"
              >
                Sign In
              </Link>
            </div>
          ) : (
            <>
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cognac-light">
                    Buyer Trade Ledger
                  </p>
                  <h1 className="mt-2 font-serif text-[36px] font-medium text-bone sm:text-[46px]">
                    Your Export Orders
                  </h1>
                </div>
                <span className="rounded-full border border-stitched bg-charcoal/80 px-4 py-2 font-mono text-[11.5px] text-sand">
                  {orders.length} total orders
                </span>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-6 flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-950/35 px-4 py-3 text-[13px] text-red-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {loading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((k) => (
                    <div
                      key={k}
                      className="luxury-card h-[140px] animate-pulse rounded-[22px]"
                    />
                  ))}
                </div>
              ) : orders.length === 0 ? (
                <div className="luxury-card flex flex-col items-center rounded-[24px] px-6 py-20 text-center">
                  <Package className="h-10 w-10 text-cognac-light/70" />
                  <h2 className="mt-4 font-serif text-[28px] text-bone">
                    No export orders yet
                  </h2>
                  <p className="mt-2 text-[14px] text-sand">
                    Explore our wholesale leather goods catalog to place your
                    first order.
                  </p>
                  <Link
                    href="/catalog"
                    className="mt-6 rounded-full bg-gradient-to-r from-cognac-light to-cognac px-6 py-2.5 text-[13.5px] font-semibold text-obsidian"
                  >
                    Browse Catalog
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => {
                    const expanded = expandedId === order.id;
                    const shipment = order.shipments[0];
                    return (
                      <div
                        key={order.id}
                        className="luxury-card overflow-hidden rounded-[22px]"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedId(expanded ? null : order.id)
                          }
                          className="flex w-full flex-wrap items-center justify-between gap-4 p-5 text-left transition-colors hover:bg-charcoal-elevated/40 sm:p-6"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[13px] font-semibold text-bone">
                                #{order.id.slice(0, 8).toUpperCase()}
                              </span>
                              <span className="rounded-full border border-cognac-light/40 bg-cognac/15 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase text-cognac-light">
                                {order.order_type}
                              </span>
                              <span className="rounded-full border border-stitched bg-obsidian px-2.5 py-0.5 font-mono text-[10px] uppercase text-sand">
                                {order.status}
                              </span>
                            </div>
                            <p className="mt-1.5 font-mono text-[11px] text-sand-dim">
                              {new Date(order.created_at).toLocaleDateString()} ·
                              IN → {order.destination_country} ·{" "}
                              {order.items.length} line item(s)
                            </p>
                          </div>

                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <p className="font-mono text-[18px] font-semibold text-bone tabular-nums">
                                {formatLocal(
                                  order.total_buyer_currency,
                                  order.currency_code,
                                  2
                                )}
                              </p>
                              <p className="font-mono text-[10.5px] text-sand-dim tabular-nums">
                                ${order.total_landed_cost_usd} USD
                              </p>
                            </div>
                            <ChevronDown
                              className={`h-5 w-5 text-sand transition-transform duration-200 ${
                                expanded ? "rotate-180 text-cognac-light" : ""
                              }`}
                            />
                          </div>
                        </button>

                        <AnimatePresence initial={false}>
                          {expanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.25 }}
                              className="overflow-hidden border-t border-stitched bg-obsidian/55"
                            >
                              <div className="space-y-5 p-5 sm:p-6">
                                {/* Shipment & Customs Progress */}
                                {shipment && (
                                  <div className="flex flex-col gap-3 rounded-2xl border border-stitched bg-charcoal/70 p-4 lg:flex-row lg:items-center lg:justify-between">
                                    <div className="flex items-center gap-3">
                                      <Truck className="h-5 w-5 text-cognac-light shrink-0" />
                                      <div>
                                        <p className="text-[13.5px] font-medium text-bone">
                                          {shipment.carrier}{" "}
                                          <span className="font-mono text-[11.5px] text-sand-dim">
                                            ({shipment.total_weight_kg} kg)
                                          </span>
                                        </p>
                                        <p className="font-mono text-[11px] text-sand-dim">
                                          Tracking:{" "}
                                          <span className="text-bone">
                                            {shipment.tracking_number ||
                                              "Pending dispatch"}
                                          </span>
                                        </p>
                                      </div>
                                    </div>
                                    <CustomsProgress
                                      status={shipment.customs_status}
                                    />
                                  </div>
                                )}

                                {/* Line Items */}
                                <div className="space-y-2.5">
                                  {order.items.map((item) => (
                                    <div
                                      key={item.id}
                                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[rgba(212,163,115,0.1)] bg-charcoal/50 px-3.5 py-2.5"
                                    >
                                      <div className="flex items-center gap-3 min-w-0">
                                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-stitched bg-obsidian">
                                          {item.product_image_url ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img
                                              src={item.product_image_url}
                                              alt={item.product_name || "Item"}
                                              className="h-full w-full object-cover"
                                            />
                                          ) : (
                                            <div className="flex h-full w-full items-center justify-center text-cognac-light/50">
                                              <Briefcase className="h-4 w-4" />
                                            </div>
                                          )}
                                        </div>
                                        <div className="min-w-0">
                                          <p className="truncate text-[13.5px] font-medium text-bone">
                                            {item.product_name || "Product"}
                                          </p>
                                          <p className="font-mono text-[10.5px] text-sand-dim">
                                            {item.product_sku} · HS{" "}
                                            {item.product_hs_code}
                                          </p>
                                        </div>
                                      </div>
                                      <div className="font-mono text-[12px] text-right tabular-nums">
                                        <p className="text-bone">
                                          ${item.line_total_usd} USD
                                        </p>
                                        <p className="text-sand-dim">
                                          {item.quantity} × $
                                          {item.unit_price_usd}
                                        </p>
                                      </div>
                                    </div>
                                  ))}
                                </div>

                                {/* Landed Cost Breakdown */}
                                <div className="grid grid-cols-2 gap-3 rounded-2xl border border-stitched bg-charcoal/60 p-4 font-mono text-[11.5px] sm:grid-cols-4">
                                  <div>
                                    <p className="text-[10px] uppercase text-sand-dim">
                                      Subtotal
                                    </p>
                                    <p className="mt-0.5 text-bone tabular-nums">
                                      ${order.subtotal_usd}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-[10px] uppercase text-sand-dim">
                                      Freight
                                    </p>
                                    <p className="mt-0.5 text-bone tabular-nums">
                                      ${order.estimated_freight_usd}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-[10px] uppercase text-sand-dim">
                                      Est. Duty
                                    </p>
                                    <p className="mt-0.5 text-bone tabular-nums">
                                      ${order.estimated_duty_usd}
                                    </p>
                                  </div>
                                  <div>
                                    <p className="text-[10px] uppercase text-sand-dim">
                                      Locked FX
                                    </p>
                                    <p className="mt-0.5 text-cognac-light tabular-nums">
                                      {Number(order.applied_fx_rate).toFixed(4)}{" "}
                                      {order.currency_code}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex justify-end">
                                  <button
                                    type="button"
                                    disabled={downloadingId === order.id}
                                    onClick={() => handleDownloadInvoice(order.id)}
                                    className="inline-flex items-center gap-2 rounded-full border border-stitched-strong bg-charcoal-elevated px-4 py-2 text-[12.5px] font-medium text-cognac-light transition-colors hover:bg-cognac/20 disabled:opacity-60"
                                  >
                                    {downloadingId === order.id ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <FileDown className="h-3.5 w-3.5" />
                                    )}
                                    Download Commercial Invoice PDF
                                  </button>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })}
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
