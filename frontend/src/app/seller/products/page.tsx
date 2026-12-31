"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Pencil,
  Archive,
  UploadCloud,
  X,
  Trash2,
  Loader2,
  AlertCircle,
  ShieldAlert,
  Briefcase,
  CheckCircle2,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SellerStudioTabs from "@/components/SellerStudioTabs";
import { useAuth } from "@/context/AuthContext";
import {
  apiFetch,
  ApiError,
  PricingTierInput,
  Product,
  ProductCategory,
} from "@/lib/api";

const CATEGORIES: ProductCategory[] = [
  "bag",
  "wallet",
  "jacket",
  "belt",
  "accessory",
];

interface TierDraft {
  tier_label: string;
  min_qty: string;
  max_qty: string;
  unit_price_usd: string;
}

const DEFAULT_TIERS: TierDraft[] = [
  { tier_label: "Retail", min_qty: "1", max_qty: "9", unit_price_usd: "" },
  {
    tier_label: "Wholesale Tier 1",
    min_qty: "10",
    max_qty: "49",
    unit_price_usd: "",
  },
  {
    tier_label: "Export Bulk",
    min_qty: "50",
    max_qty: "",
    unit_price_usd: "",
  },
];

export default function SellerProductsPage() {
  const { user, token, loading: authLoading } = useAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form state
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<ProductCategory>("bag");
  const [hsCode, setHsCode] = useState("4202.21");
  const [weightKg, setWeightKg] = useState("1.500");
  const [moq, setMoq] = useState("1");
  const [basePriceUsd, setBasePriceUsd] = useState("");
  const [stockQty, setStockQty] = useState("0");
  const [imageUrl, setImageUrl] = useState("");
  const [tiers, setTiers] = useState<TierDraft[]>(DEFAULT_TIERS);

  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isAuthorized = user && (user.role === "seller" || user.role === "admin");

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 3200);
  };

  const fetchSellerProducts = useCallback(async () => {
    if (!token || !isAuthorized) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const sellerOnlyFlag = user?.role === "admin" ? "false" : "true";
      const data = await apiFetch<Product[]>(
        `/api/products?seller_only=${sellerOnlyFlag}&sort=newest`,
        { token }
      );
      setProducts(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load your products."
      );
    } finally {
      setLoading(false);
    }
  }, [token, isAuthorized, user?.role]);

  useEffect(() => {
    if (!authLoading) {
      fetchSellerProducts();
    }
  }, [authLoading, fetchSellerProducts]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setSku("");
    setName("");
    setDescription("");
    setCategory("bag");
    setHsCode("4202.21");
    setWeightKg("1.500");
    setMoq("5");
    setBasePriceUsd("");
    setStockQty("100");
    setImageUrl("");
    setTiers(DEFAULT_TIERS.map((t) => ({ ...t })));
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setSku(product.sku);
    setName(product.name);
    setDescription(product.description || "");
    setCategory(product.category);
    setHsCode(product.hs_code);
    setWeightKg(String(product.weight_kg));
    setMoq(String(product.moq));
    setBasePriceUsd(String(product.base_price_usd));
    setStockQty(String(product.stock_qty));
    setImageUrl(product.image_url || "");
    setTiers(
      product.pricing_tiers.length > 0
        ? product.pricing_tiers.map((t) => ({
            tier_label: t.tier_label,
            min_qty: String(t.min_qty),
            max_qty: t.max_qty !== null ? String(t.max_qty) : "",
            unit_price_usd: String(t.unit_price_usd),
          }))
        : DEFAULT_TIERS.map((t) => ({ ...t }))
    );
    setFormError(null);
    setModalOpen(true);
  };

  const handleImageFile = async (file: File) => {
    if (!token) return;
    setFormError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await apiFetch<{ image_url: string }>(
        "/api/products/upload-image",
        {
          method: "POST",
          body: formData,
          token,
        }
      );
      setImageUrl(res.image_url);
      showToast("Image uploaded to Cloudinary.");
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Image upload failed."
      );
    } finally {
      setUploading(false);
    }
  };

  const handleTierChange = (
    idx: number,
    field: keyof TierDraft,
    value: string
  ) => {
    setTiers((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const addTierRow = () => {
    setTiers((prev) => [
      ...prev,
      { tier_label: "", min_qty: "", max_qty: "", unit_price_usd: "" },
    ]);
  };

  const removeTierRow = (idx: number) => {
    setTiers((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setFormError(null);

    const parsedTiers: PricingTierInput[] = [];
    for (const t of tiers) {
      if (!t.tier_label.trim() && !t.unit_price_usd.trim()) continue;
      const minQty = Number(t.min_qty);
      const maxQty = t.max_qty.trim() ? Number(t.max_qty) : null;
      const unitPrice = Number(t.unit_price_usd);
      if (
        !t.tier_label.trim() ||
        !Number.isInteger(minQty) ||
        minQty < 1 ||
        !Number.isFinite(unitPrice) ||
        unitPrice <= 0
      ) {
        setFormError(
          "Each pricing tier needs a label, min qty >= 1, and unit price > 0."
        );
        return;
      }
      if (maxQty !== null && maxQty < minQty) {
        setFormError("Tier max qty must be greater than or equal to min qty.");
        return;
      }
      parsedTiers.push({
        tier_label: t.tier_label.trim(),
        min_qty: minQty,
        max_qty: maxQty,
        unit_price_usd: unitPrice,
      });
    }

    const payload = {
      sku: sku.trim().toUpperCase(),
      name: name.trim(),
      description: description.trim() || null,
      category,
      hs_code: hsCode.trim(),
      weight_kg: Number(weightKg),
      moq: Number(moq),
      base_price_usd: Number(basePriceUsd),
      stock_qty: Number(stockQty),
      image_url: imageUrl.trim() || null,
      pricing_tiers: parsedTiers,
    };

    setSaving(true);
    try {
      if (editingProduct) {
        await apiFetch<Product>(`/api/products/${editingProduct.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
          token,
        });
        showToast("Product updated successfully.");
      } else {
        await apiFetch<Product>("/api/products", {
          method: "POST",
          body: JSON.stringify(payload),
          token,
        });
        showToast("New product published to catalog.");
      }
      setModalOpen(false);
      fetchSellerProducts();
    } catch (err) {
      setFormError(
        err instanceof ApiError ? err.message : "Failed to save product."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async (product: Product) => {
    if (!token) return;
    const ok = window.confirm(
      `Archive "${product.name}"? It will be hidden from the storefront while preserving historical orders.`
    );
    if (!ok) return;

    try {
      await apiFetch(`/api/products/${product.id}`, {
        method: "DELETE",
        token,
      });
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      showToast(`Archived ${product.sku}.`);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to archive product."
      );
    }
  };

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
            <div className="luxury-card h-[320px] animate-pulse rounded-[24px]" />
          ) : !isAuthorized ? (
            <div className="luxury-card mx-auto flex max-w-[580px] flex-col items-center rounded-[26px] px-6 py-16 text-center">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-stitched bg-obsidian text-cognac-light">
                <ShieldAlert className="h-6 w-6" />
              </span>
              <h1 className="mt-5 font-serif text-[34px] text-bone">
                Seller Studio Access Required
              </h1>
              <p className="mt-2.5 text-[14.5px] leading-[1.65] text-sand">
                {user
                  ? `You are signed in as a ${user.role}. Switch to a verified seller or admin account to manage export SKUs and bulk pricing tiers.`
                  : "Sign in with a verified tannery seller account to publish products, upload Cloudinary imagery, and configure bulk pricing tiers."}
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link
                  href="/login"
                  className="rounded-full bg-gradient-to-r from-cognac-light to-cognac px-6 py-2.5 text-[14px] font-semibold text-obsidian"
                >
                  Sign In as Seller
                </Link>
                <Link
                  href="/catalog"
                  className="rounded-full border border-stitched px-6 py-2.5 text-[14px] font-medium text-bone hover:border-stitched-strong"
                >
                  Browse Catalog
                </Link>
              </div>
            </div>
          ) : (
            <>
              <SellerStudioTabs />
              <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cognac-light">
                    Seller Studio
                  </p>
                  <h1 className="mt-2 font-serif text-[36px] font-medium leading-[1.08] text-bone sm:text-[46px]">
                    Manage Export Catalog
                  </h1>
                  <p className="mt-1.5 text-[14.5px] text-sand">
                    {user.company_name || user.full_name} ·{" "}
                    <span className="font-mono text-cognac-light">
                      {products.length}
                    </span>{" "}
                    active listings
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center justify-center gap-2 self-start rounded-full bg-gradient-to-r from-cognac-light to-cognac px-5 py-3 text-[13.5px] font-semibold text-obsidian shadow-[0_10px_30px_-12px_rgba(224,169,109,0.75)] transition-all hover:brightness-105 sm:self-auto"
                >
                  <Plus className="h-4 w-4" />
                  Add Product
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-6 flex items-start gap-2.5 rounded-xl border border-red-400/30 bg-red-950/35 px-4 py-3 text-[13px] text-red-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
                  <span>{error}</span>
                </div>
              )}

              {loading ? (
                <div className="luxury-card h-[300px] animate-pulse rounded-[22px]" />
              ) : products.length === 0 ? (
                <div className="luxury-card flex flex-col items-center justify-center rounded-[24px] px-6 py-20 text-center">
                  <Briefcase className="h-10 w-10 text-cognac-light/70" />
                  <h2 className="mt-4 font-serif text-[28px] text-bone">
                    No active products yet
                  </h2>
                  <p className="mt-2 max-w-[400px] text-[14px] text-sand">
                    Publish your first leather goods SKU with Cloudinary images
                    and tiered wholesale pricing.
                  </p>
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-cognac-light to-cognac px-6 py-2.5 text-[13.5px] font-semibold text-obsidian"
                  >
                    <Plus className="h-4 w-4" />
                    Add First Product
                  </button>
                </div>
              ) : (
                <div className="luxury-card overflow-x-auto rounded-[22px]">
                  <table className="w-full min-w-[760px] text-left text-[13.5px]">
                    <thead>
                      <tr className="border-b border-stitched bg-obsidian/80 font-mono text-[10.5px] uppercase tracking-[0.14em] text-sand-dim">
                        <th className="px-5 py-3.5">Product</th>
                        <th className="px-4 py-3.5">SKU / HS</th>
                        <th className="px-4 py-3.5">MOQ / Stock</th>
                        <th className="px-4 py-3.5">Pricing</th>
                        <th className="px-4 py-3.5">Tiers</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((p) => (
                        <tr
                          key={p.id}
                          className="border-b border-[rgba(212,163,115,0.08)] last:border-b-0 transition-colors hover:bg-charcoal-elevated/50"
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-stitched bg-obsidian">
                                {p.image_url ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={p.image_url}
                                    alt={p.name}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-cognac-light/50">
                                    <Briefcase className="h-5 w-5" />
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0">
                                <Link
                                  href={`/catalog/${p.id}`}
                                  className="block truncate font-medium text-bone hover:text-cognac-light"
                                >
                                  {p.name}
                                </Link>
                                <span className="font-mono text-[10.5px] uppercase text-sand-dim">
                                  {p.category} · {Number(p.weight_kg).toFixed(2)}{" "}
                                  kg
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[12px]">
                            <p className="text-bone">{p.sku}</p>
                            <p className="text-cognac-light">HS {p.hs_code}</p>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[12px] tabular-nums">
                            <p className="text-bone">MOQ {p.moq}</p>
                            <p className="text-sand-dim">{p.stock_qty} pcs</p>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[12px] tabular-nums">
                            <p className="text-bone">${p.base_price_usd}</p>
                            {p.lowest_tier_price_usd && (
                              <p className="text-emerald-300">
                                Min ${p.lowest_tier_price_usd}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[12px] text-sand">
                            {p.pricing_tiers.length} tiers
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEditModal(p)}
                                className="inline-flex items-center gap-1 rounded-full border border-stitched bg-obsidian/70 px-3 py-1.5 text-[12px] text-bone transition-colors hover:border-stitched-strong hover:text-cognac-light"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => handleArchive(p)}
                                className="inline-flex items-center gap-1 rounded-full border border-red-400/25 bg-red-950/20 px-3 py-1.5 text-[12px] text-red-200 transition-colors hover:border-red-400/50 hover:bg-red-950/40"
                              >
                                <Archive className="h-3.5 w-3.5" />
                                Archive
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />

      {/* Add / Edit Product Modal */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModalOpen(false)}
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
              aria-hidden="true"
            />
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.98 }}
              className="luxury-card relative z-10 max-h-[90vh] w-full max-w-[760px] overflow-y-auto rounded-[26px] p-6 sm:p-8"
              role="dialog"
              aria-modal="true"
            >
              <div className="mb-6 flex items-center justify-between border-b border-stitched pb-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-cognac-light">
                    {editingProduct ? "Edit Listing" : "New Listing"}
                  </p>
                  <h2 className="mt-1 font-serif text-[28px] text-bone">
                    {editingProduct
                      ? editingProduct.name
                      : "Publish Export Product"}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close modal"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-stitched text-sand hover:text-bone"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-2 rounded-xl border border-red-400/30 bg-red-950/35 px-4 py-3 text-[13px] text-red-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-300" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSave} className="space-y-5">
                {/* Drag & Drop Cloudinary Image Upload */}
                <div>
                  <label className="mb-2 block font-mono text-[10.5px] uppercase tracking-[0.14em] text-sand">
                    Product Image (Cloudinary)
                  </label>
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragActive(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) handleImageFile(file);
                    }}
                    className={`flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed p-5 text-center transition-colors sm:flex-row sm:text-left ${
                      dragActive
                        ? "border-cognac-light bg-cognac/15"
                        : "border-stitched bg-obsidian/65"
                    }`}
                  >
                    <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-stitched bg-charcoal">
                      {imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={imageUrl}
                          alt="Product preview"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-cognac-light/60">
                          <UploadCloud className="h-6 w-6" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-[13.5px] font-medium text-bone">
                        Drag & drop JPEG, PNG, or WEBP (max 5 MB)
                      </p>
                      <p className="mt-0.5 text-[12px] text-sand-dim">
                        Uploads directly to Cloudinary folder{" "}
                        <span className="font-mono">leatherflow/products</span>
                      </p>
                      <label className="mt-2.5 inline-flex cursor-pointer items-center gap-2 rounded-full border border-stitched bg-charcoal px-3.5 py-1.5 text-[12px] font-medium text-bone hover:border-stitched-strong">
                        {uploading ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-cognac-light" />
                            Uploading...
                          </>
                        ) : (
                          <>
                            <UploadCloud className="h-3.5 w-3.5 text-cognac-light" />
                            Choose File
                          </>
                        )}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleImageFile(file);
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[0.14em] text-sand">
                      SKU *
                    </label>
                    <input
                      type="text"
                      required
                      value={sku}
                      onChange={(e) => setSku(e.target.value)}
                      placeholder="LF-BG-109"
                      className="w-full rounded-xl border border-stitched bg-obsidian/80 px-3.5 py-2.5 font-mono text-[13.5px] text-bone outline-none focus:border-cognac-light"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[0.14em] text-sand">
                      Category *
                    </label>
                    <select
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as ProductCategory)
                      }
                      className="w-full rounded-xl border border-stitched bg-obsidian/90 px-3.5 py-2.5 text-[13.5px] capitalize text-bone outline-none focus:border-cognac-light"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c} className="bg-charcoal">
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[0.14em] text-sand">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full-Grain Saddle Weekender"
                    className="w-full rounded-xl border border-stitched bg-obsidian/80 px-3.5 py-2.5 text-[14px] text-bone outline-none focus:border-cognac-light"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block font-mono text-[10.5px] uppercase tracking-[0.14em] text-sand">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Hide grade, hardware, lining, export packaging..."
                    className="w-full rounded-xl border border-stitched bg-obsidian/80 px-3.5 py-2.5 text-[13.5px] text-bone outline-none focus:border-cognac-light"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div>
                    <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-sand">
                      HS Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={hsCode}
                      onChange={(e) => setHsCode(e.target.value)}
                      className="w-full rounded-xl border border-stitched bg-obsidian/80 px-3 py-2 font-mono text-[13px] text-bone outline-none focus:border-cognac-light"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-sand">
                      Weight (kg) *
                    </label>
                    <input
                      type="number"
                      step="0.001"
                      min="0.001"
                      required
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                      className="w-full rounded-xl border border-stitched bg-obsidian/80 px-3 py-2 font-mono text-[13px] text-bone outline-none focus:border-cognac-light"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-sand">
                      Base USD *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={basePriceUsd}
                      onChange={(e) => setBasePriceUsd(e.target.value)}
                      className="w-full rounded-xl border border-stitched bg-obsidian/80 px-3 py-2 font-mono text-[13px] text-bone outline-none focus:border-cognac-light"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-sand">
                      MOQ / Stock
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <input
                        type="number"
                        min="1"
                        required
                        value={moq}
                        onChange={(e) => setMoq(e.target.value)}
                        title="MOQ"
                        className="w-full rounded-xl border border-stitched bg-obsidian/80 px-2 py-2 font-mono text-[12px] text-bone outline-none focus:border-cognac-light"
                      />
                      <input
                        type="number"
                        min="0"
                        required
                        value={stockQty}
                        onChange={(e) => setStockQty(e.target.value)}
                        title="Stock Qty"
                        className="w-full rounded-xl border border-stitched bg-obsidian/80 px-2 py-2 font-mono text-[12px] text-bone outline-none focus:border-cognac-light"
                      />
                    </div>
                  </div>
                </div>

                {/* Dynamic Pricing Tiers Builder */}
                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <label className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-sand">
                      Bulk Pricing Tiers
                    </label>
                    <button
                      type="button"
                      onClick={addTierRow}
                      className="inline-flex items-center gap-1 rounded-full border border-stitched px-3 py-1 font-mono text-[10.5px] text-cognac-light hover:border-stitched-strong"
                    >
                      <Plus className="h-3 w-3" /> Add Tier
                    </button>
                  </div>

                  <div className="space-y-2">
                    {tiers.map((tier, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-1 gap-2 rounded-xl border border-stitched bg-obsidian/65 p-3 sm:grid-cols-[1.4fr_0.7fr_0.7fr_0.9fr_auto]"
                      >
                        <input
                          type="text"
                          placeholder="Tier label"
                          value={tier.tier_label}
                          onChange={(e) =>
                            handleTierChange(idx, "tier_label", e.target.value)
                          }
                          className="rounded-lg border border-stitched bg-charcoal px-2.5 py-1.5 text-[12.5px] text-bone outline-none focus:border-cognac-light"
                        />
                        <input
                          type="number"
                          min="1"
                          placeholder="Min"
                          value={tier.min_qty}
                          onChange={(e) =>
                            handleTierChange(idx, "min_qty", e.target.value)
                          }
                          className="rounded-lg border border-stitched bg-charcoal px-2.5 py-1.5 font-mono text-[12px] text-bone outline-none focus:border-cognac-light"
                        />
                        <input
                          type="number"
                          min="1"
                          placeholder="Max (∞)"
                          value={tier.max_qty}
                          onChange={(e) =>
                            handleTierChange(idx, "max_qty", e.target.value)
                          }
                          className="rounded-lg border border-stitched bg-charcoal px-2.5 py-1.5 font-mono text-[12px] text-bone outline-none focus:border-cognac-light"
                        />
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          placeholder="USD/ea"
                          value={tier.unit_price_usd}
                          onChange={(e) =>
                            handleTierChange(
                              idx,
                              "unit_price_usd",
                              e.target.value
                            )
                          }
                          className="rounded-lg border border-stitched bg-charcoal px-2.5 py-1.5 font-mono text-[12px] text-bone outline-none focus:border-cognac-light"
                        />
                        <button
                          type="button"
                          onClick={() => removeTierRow(idx)}
                          aria-label="Remove tier"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stitched text-sand hover:border-red-400/50 hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-stitched pt-5">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="rounded-full border border-stitched px-5 py-2.5 text-[13.5px] font-medium text-sand hover:text-bone"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving || uploading}
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-cognac-light to-cognac px-6 py-2.5 text-[13.5px] font-semibold text-obsidian disabled:opacity-60"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Saving...
                      </>
                    ) : editingProduct ? (
                      "Save Changes"
                    ) : (
                      "Publish Product"
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
