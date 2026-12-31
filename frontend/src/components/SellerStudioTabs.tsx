"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { BarChart3, Package, TrendingUp, Truck } from "lucide-react";

const TABS = [
  { label: "Catalog", href: "/seller/products", icon: Package },
  { label: "Incoming Orders", href: "/seller/orders", icon: Truck },
  { label: "Export Analytics", href: "/seller/analytics", icon: BarChart3 },
  { label: "Demand & Restock", href: "/seller/forecast", icon: TrendingUp },
];

export default function SellerStudioTabs() {
  const pathname = usePathname();

  return (
    <div
      className="mb-6 inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-stitched bg-charcoal/85 p-1 no-scrollbar"
      role="tablist"
      aria-label="Seller Studio sections"
    >
      {TABS.map((tab) => {
        const Icon = tab.icon;
        const active = pathname === tab.href;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            role="tab"
            aria-selected={active}
            className={`relative inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[13px] font-medium transition-colors ${
              active ? "text-obsidian" : "text-sand hover:text-bone"
            }`}
          >
            {active && (
              <motion.span
                layoutId="seller-studio-tab-pill"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full bg-gradient-to-r from-cognac-light to-cognac"
              />
            )}
            <Icon className="relative z-10 h-3.5 w-3.5" />
            <span className="relative z-10 whitespace-nowrap">{tab.label}</span>
          </Link>
        );
      })}
    </div>
  );
}
