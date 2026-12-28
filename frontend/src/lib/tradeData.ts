export type CurrencyCode = "USD" | "EUR" | "GBP" | "AED" | "INR";

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  label: string;
  rateFromUsd: number;
  locale: string;
}

export const CURRENCIES: CurrencyConfig[] = [
  { code: "USD", symbol: "$", label: "US Dollar", rateFromUsd: 1, locale: "en-US" },
  { code: "EUR", symbol: "€", label: "Euro", rateFromUsd: 0.92, locale: "de-DE" },
  { code: "GBP", symbol: "£", label: "British Pound", rateFromUsd: 0.79, locale: "en-GB" },
  { code: "AED", symbol: "AED ", label: "UAE Dirham", rateFromUsd: 3.6725, locale: "en-AE" },
  { code: "INR", symbol: "₹", label: "Indian Rupee", rateFromUsd: 83.4, locale: "en-IN" },
];

export const CURRENCY_MAP: Record<CurrencyCode, CurrencyConfig> = CURRENCIES.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<CurrencyCode, CurrencyConfig>
);

export function formatMoney(amountUsd: number, currency: CurrencyCode, decimals = 0): string {
  const cfg = CURRENCY_MAP[currency];
  const converted = amountUsd * cfg.rateFromUsd;
  const formatted = new Intl.NumberFormat(cfg.locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(converted);
  return `${cfg.symbol}${formatted}`;
}

export interface DestinationCountry {
  code: "US" | "DE" | "GB" | "AE";
  name: string;
  hub: string;
  dutyRate: number;
  freightPerKgUsd: number;
  transitDays: string;
  flag: string;
}

export const DESTINATIONS: DestinationCountry[] = [
  {
    code: "US",
    name: "United States",
    hub: "Newark / LAX",
    dutyRate: 0.085,
    freightPerKgUsd: 9.8,
    transitDays: "5–7 days",
    flag: "US",
  },
  {
    code: "DE",
    name: "Germany (EU)",
    hub: "Frankfurt / Hamburg",
    dutyRate: 0.037,
    freightPerKgUsd: 8.6,
    transitDays: "4–6 days",
    flag: "DE",
  },
  {
    code: "GB",
    name: "United Kingdom",
    hub: "London Heathrow",
    dutyRate: 0.04,
    freightPerKgUsd: 8.9,
    transitDays: "4–6 days",
    flag: "GB",
  },
  {
    code: "AE",
    name: "UAE",
    hub: "Dubai Jebel Ali",
    dutyRate: 0.05,
    freightPerKgUsd: 5.4,
    transitDays: "2–4 days",
    flag: "AE",
  },
];

export interface PricingTierPreview {
  id: "b2c" | "boutique" | "wholesale";
  label: string;
  range: string;
  qty: number;
  minQty: number;
  maxQty: number | null;
  unitPriceUsd: number;
  orderType: "B2C" | "B2B";
  savingsLabel: string;
}

export const WEEKENDER_PRODUCT = {
  sku: "LF-WK-4202-CGN",
  name: "Full-Grain Leather Weekender Bag",
  origin: "Kanpur Tannery Cluster, IN",
  hsCode: "4202.91",
  unitWeightKg: 1.85,
  hideGrade: "Vegetable-Tanned Full Grain",
  tiers: [
    {
      id: "b2c",
      label: "Sample / Retail",
      range: "1–9 units",
      qty: 1,
      minQty: 1,
      maxQty: 9,
      unitPriceUsd: 240,
      orderType: "B2C",
      savingsLabel: "List",
    },
    {
      id: "boutique",
      label: "Boutique Run",
      range: "10–49 units",
      qty: 15,
      minQty: 10,
      maxQty: 49,
      unitPriceUsd: 178,
      orderType: "B2B",
      savingsLabel: "−26%",
    },
    {
      id: "wholesale",
      label: "Export Container",
      range: "50+ units",
      qty: 60,
      minQty: 50,
      maxQty: null,
      unitPriceUsd: 132,
      orderType: "B2B",
      savingsLabel: "−45%",
    },
  ] as PricingTierPreview[],
};

export interface CategoryCardData {
  id: string;
  title: string;
  subtitle: string;
  hsCode: string;
  moqLabel: string;
  startingUsd: number;
  leadTime: string;
  imageUrl: string;
  gradientClass: string;
  accentNote: string;
}

export const SHOWCASE_CATEGORIES: CategoryCardData[] = [
  {
    id: "bags",
    title: "Structured Bags",
    subtitle: "Weekenders, briefcases, totes & cabin duffels",
    hsCode: "HS 4202.21",
    moqLabel: "MOQ 10 pcs",
    startingUsd: 118,
    leadTime: "18-day dispatch",
    imageUrl:
      "https://images.unsplash.com/photo-1473187983050-84c4e36502b7?auto=format&fit=crop&w=1000&q=85",
    gradientClass: "from-[#3E2414] via-[#1C120C] to-[#0B0908]",
    accentNote: "Full-grain cowhide · Brass YKK hardware",
  },
  {
    id: "jackets",
    title: "Outerwear & Jackets",
    subtitle: "Moto, aviator & tailored nappa silhouettes",
    hsCode: "HS 4203.10",
    moqLabel: "MOQ 15 pcs",
    startingUsd: 145,
    leadTime: "24-day dispatch",
    imageUrl:
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1000&q=85",
    gradientClass: "from-[#2D1D14] via-[#17110D] to-[#0B0908]",
    accentNote: "Lambskin & buffalo hide · Quilted lining",
  },
  {
    id: "wallets",
    title: "Small Leather Goods",
    subtitle: "RFID bifolds, cardholders & passport folios",
    hsCode: "HS 4202.31",
    moqLabel: "MOQ 50 pcs",
    startingUsd: 14,
    leadTime: "12-day dispatch",
    imageUrl:
      "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=1000&q=85",
    gradientClass: "from-[#472B18] via-[#1E140E] to-[#0B0908]",
    accentNote: "Vegetable-tanned · Custom debossing",
  },
  {
    id: "belts",
    title: "Belts & Straps",
    subtitle: "Hand-burnished dress belts & heavy bridle straps",
    hsCode: "HS 4203.30",
    moqLabel: "MOQ 40 pcs",
    startingUsd: 16,
    leadTime: "14-day dispatch",
    imageUrl:
      "https://images.unsplash.com/photo-1755018683512-32a26511a3db?auto=format&fit=crop&w=1000&q=85",
    gradientClass: "from-[#352113] via-[#19120D] to-[#0B0908]",
    accentNote: "Solid brass buckles · 4mm single bend",
  },
];
