"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShieldAlert,
  Truck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Package,
  FileDown,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SellerStudioTabs from "@/components/SellerStudioTabs";
import { useAuth } from "@/context/AuthContext";
import {
  apiFetch,
  ApiError,
  CustomsStatus,
  downloadCommercialInvoicePdf,
  OrderRecord,
  OrderStatus,
} from "@/lib/api";

const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

const CUSTOMS_STATUSES: CustomsStatus[] = [
  "awaiting_clearance",
  "in_customs",
  "cleared",
  "held",
];

const CARRIERS = [
  "DHL Express",
  "FedEx International",
  "Aramex",
  "UPS Worldwide",
];

function SellerOrderCard({
  order,
  token,
  onUpdated,
  onNotify,
}: {
  order: OrderRecord;
  token: string;
  onUpdated: (updated: OrderRecord) => void;
  onNotify: (msg: string) => void;
}) {
  const shipment = order.shipments[0];
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [carrier, setCarrier] = useState(shipment?.carrier || "DHL Express");
  const [tracking, setTracking] = useState(shipment?.tracking_number || "");
  const [customsStatus, setCustomsStatus] = useState<CustomsStatus>(
    shipment?.customs_status || "awaiting_clearance"
  );
  const [savingStatus, setSavingStatus] = useState(false);
  const [savingShip, setSavingShip] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [rowError, setRowError] = useState<string | null>(null);

  const handleInvoicePdf = async () => {
    setRowError(null);
    setDownloadingPdf(true);
    try {
      await downloadCommercialInvoicePdf(order.id, token);
    } catch (err) {
      setRowError(
        err instanceof Error ? err.message : "Could not generate invoice PDF."
      );
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleStatusSave = async () => {
    setRowError(null);
    if (status === "cancelled" && order.status !== "cancelled") {
      const ok = window.confirm(
        "Cancel this order? Product stock quantities will be restored atomically."
      );
      if (!ok) return;
    }
    setSavingStatus(true);
    try {
      const updated = await apiFetch<OrderRecord>(
        `/api/orders/${order.id}/status`,
        {
          method: "PATCH",
          token,
          body: JSON.stringify({ status }),
        }
      );
      onUpdated(updated);
      onNotify(`Order #${order.id.slice(0, 8).toUpperCase()} status set to ${status}.`);
    } catch (err) {
      setRowError(
        err instanceof ApiError ? err.message : "Could not update status."
      );
    } finally {
      setSavingStatus(false);
    }
  };

  const handleShipmentSave = async () => {
    setRowError(null);
    setSavingShip(true);
    try {
      const updated = await apiFetch<OrderRecord>(
        `/api/orders/${order.id}/shipment`,
        {
          method: "PATCH",
          token,
          body: JSON.stringify({
            carrier,
            tracking_number: tracking.trim() || null,
            customs_status: customsStatus,
          }),
        }
      );
      onUpdated(updated);
      onNotify(`Shipment updated for #${order.id.slice(0, 8).toUpperCase()}.`);
    } catch (err) {
      setRowError(
        err instanceof ApiError ? err.message : "Could not update shipment."
      );
    } finally {
      setSavingShip(false);
    }
  };

  return (
    <div className="luxury-card rounded-[22px] p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stitched pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[13.5px] font-semibold text-bone">
              #{order.id.slice(0, 8).toUpperCase()}
            </span>
            <span className="rounded-full border border-cognac-light/40 bg-cognac/15 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase text-cognac-light">
              {order.order_type}
            </span>
            <span className="rounded-full border border-stitched bg-obsidian px-2.5 py-0.5 font-mono text-[10px] uppercase text-sand">
              {order.status}
            </span>
          </div>
          <p className="mt-1.5 text-[13px] text-sand">
            Buyer:{" "}
            <span className="text-bone">
              {order.buyer_company_name || order.buyer_name || order.buyer_email}
            </span>{" "}
            · IN →{" "}
            <span className="font-mono text-cognac-light">
              {order.destination_country}
            </span>
          </p>
        </div>

        <div className="text-left sm:text-right font-mono tabular-nums">
          <p className="text-[18px] font-semibold text-bone">
            ${order.total_landed_cost_usd} USD
          </p>
          <p className="text-[11px] text-sand-dim">
            {order.items.reduce((acc, i) => acc + i.quantity, 0)} units ·{" "}
            {shipment?.total_weight_kg || "—"} kg
          </p>
        </div>
      </div>

      {/* Items preview */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {order.items.map((item) => (
            <span
              key={item.id}
              className="rounded-lg border border-stitched bg-obsidian/70 px-2.5 py-1 font-mono text-[11px] text-sand"
            >
              {item.product_sku} × {item.quantity}
            </span>
          ))}
        </div>
        <button
          type="button"
          disabled={downloadingPdf}
          onClick={handleInvoicePdf}
          className="inline-flex items-center gap-1.5 rounded-full border border-stitched-strong bg-obsidian/80 px-3.5 py-1.5 font-mono text-[11px] text-cognac-light transition-colors hover:bg-cognac/20 disabled:opacity-60"
        >
          {downloadingPdf ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <FileDown className="h-3.5 w-3.5" />
          )}
          Invoice PDF
        </button>
      </div>

      {rowError && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-950/35 px-3 py-2 text-[12px] text-red-200"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{rowError}</span>
        </div>
      )}

      {/* Controls */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex items-end gap-2 lg:col-span-4">
          <div className="flex-1">
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-sand-dim">
              Order Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as OrderStatus)}
              className="w-full rounded-xl border border-stitched bg-obsidian/90 px-3 py-2 text-[12.5px] capitalize text-bone outline-none focus:border-cognac-light"
            >
              {ORDER_STATUSES.map((st) => (
                <option key={st} value={st} className="bg-charcoal">
                  {st}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            disabled={savingStatus}
            onClick={handleStatusSave}
            className="inline-flex h-[38px] items-center justify-center rounded-xl border border-stitched-strong bg-charcoal-elevated px-3.5 text-[12px] font-medium text-cognac-light transition-colors hover:bg-cognac/20 disabled:opacity-60"
          >
            {savingStatus ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              "Update"
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1.1fr_1fr_auto] sm:items-end lg:col-span-8">
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-sand-dim">
              Carrier
            </label>
            <select
              value={carrier}
              onChange={(e) => setCarrier(e.target.value)}
              className="w-full rounded-xl border border-stitched bg-obsidian/90 px-2.5 py-2 text-[12px] text-bone outline-none focus:border-cognac-light"
            >
              {CARRIERS.map((c) => (
                <option key={c} value={c} className="bg-charcoal">
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-sand-dim">
              Tracking #
            </label>
            <input
              type="text"
              value={tracking}
              onChange={(e) => setTracking(e.target.value)}
              placeholder="DHL-LF-2026..."
              className="w-full rounded-xl border border-stitched bg-obsidian/90 px-2.5 py-2 font-mono text-[12px] text-bone outline-none focus:border-cognac-light"
            />
          </div>
          <div>
            <label className="mb-1 block font-mono text-[10px] uppercase tracking-[0.12em] text-sand-dim">
              Customs Status
            </label>
            <select
              value={customsStatus}
              onChange={(e) =>
                setCustomsStatus(e.target.value as CustomsStatus)
              }
              className="w-full rounded-xl border border-stitched bg-obsidian/90 px-2.5 py-2 text-[12px] text-bone outline-none focus:border-cognac-light"
            >
              {CUSTOMS_STATUSES.map((cs) => (
                <option key={cs} value={cs} className="bg-charcoal">
                  {cs.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            disabled={savingShip}
            onClick={handleShipmentSave}
            className="inline-flex h-[38px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cognac-light to-cognac px-4 text-[12px] font-semibold text-obsidian disabled:opacity-60"
          >
            {savingShip ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <>
                <Truck className="h-3.5 w-3.5" />
                Save
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SellerOrdersPage() {
  const { user, token, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const isAuthorized = user && (user.role === "seller" || user.role === "admin");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const loadOrders = useCallback(async () => {
    if (!token || !isAuthorized) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<OrderRecord[]>("/api/orders/seller/incoming", {
        token,
      });
      setOrders(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load incoming orders."
      );
    } finally {
      setLoading(false);
    }
  }, [token, isAuthorized]);

  useEffect(() => {
    if (!authLoading) loadOrders();
  }, [authLoading, loadOrders]);

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-clip bg-obsidian">
      <Navbar />
      <main className="relative flex-1 w-full">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[360px] bg-cognac-radial"
          aria-hidden="true"
        />

        <div className="relative mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 sm:py-14 lg:px-10">
          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="fixed right-4 top-20 z-50 flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-950/90 px-4 py-2.5 text-[13px] text-emerald-200 shadow-2xl backdrop-blur-md sm:right-6"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-300" />
                {toast}
              </motion.div>
            )}
          </AnimatePresence>

          {authLoading ? (
            <div className="luxury-card h-[300px] animate-pulse rounded-[24px]" />
          ) : !isAuthorized ? (
            <div className="luxury-card mx-auto flex max-w-[560px] flex-col items-center rounded-[26px] px-6 py-16 text-center">
              <ShieldAlert className="h-10 w-10 text-cognac-light" />
              <h1 className="mt-4 font-serif text-[32px] text-bone">
                Fulfillment Desk Restricted
              </h1>
              <p className="mt-2 text-[14px] text-sand">
                Sign in with a verified seller or admin account to manage
                incoming export orders and customs tracking.
              </p>
              <Link
                href="/login"
                className="mt-6 rounded-full bg-gradient-to-r from-cognac-light to-cognac px-6 py-2.5 text-[14px] font-semibold text-obsidian"
              >
                Sign In as Seller
              </Link>
            </div>
          ) : (
            <>
              <SellerStudioTabs />
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cognac-light">
                    Seller Fulfillment Desk
                  </p>
                  <h1 className="mt-2 font-serif text-[36px] font-medium text-bone sm:text-[46px]">
                    Incoming Export Orders
                  </h1>
                </div>
                <span className="rounded-full border border-stitched bg-charcoal/80 px-4 py-2 font-mono text-[11.5px] text-sand">
                  {orders.length} active shipments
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
                      className="luxury-card h-[180px] animate-pulse rounded-[22px]"
                    />
                  ))}
                </div>
              ) : orders.length === 0 ? (
                <div className="luxury-card flex flex-col items-center rounded-[24px] px-6 py-20 text-center">
                  <Package className="h-10 w-10 text-cognac-light/70" />
                  <h2 className="mt-4 font-serif text-[28px] text-bone">
                    No incoming orders yet
                  </h2>
                  <p className="mt-2 text-[14px] text-sand">
                    Orders containing your products will appear here for dispatch
                    and customs tracking.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <SellerOrderCard
                      key={order.id}
                      order={order}
                      token={token!}
                      onNotify={showToast}
                      onUpdated={(updated) =>
                        setOrders((prev) =>
                          prev.map((o) => (o.id === updated.id ? updated : o))
                        )
                      }
                    />
                  ))}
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
