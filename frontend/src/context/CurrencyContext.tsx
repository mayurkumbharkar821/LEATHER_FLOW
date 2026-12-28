"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { CurrencyCode, CURRENCY_MAP, CurrencyConfig } from "@/lib/tradeData";
import { apiFetch, ExchangeRateItem } from "@/lib/api";

interface CurrencyContextValue {
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  config: CurrencyConfig;
  rates: Record<string, number>;
  formatConverted: (amountUsd: number | string, decimals?: number) => string;
  formatLocal: (amount: number | string, code?: string, decimals?: number) => string;
}

const DEFAULT_RATES: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  AED: 3.6725,
  INR: 84.2,
  AUD: 1.53,
  CAD: 1.36,
  JPY: 154.5,
};

const CurrencyContext = createContext<CurrencyContextValue | undefined>(
  undefined
);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrency] = useState<CurrencyCode>("USD");
  const [rates, setRates] = useState<Record<string, number>>(DEFAULT_RATES);

  useEffect(() => {
    let active = true;
    async function loadRates() {
      try {
        const items = await apiFetch<ExchangeRateItem[]>("/api/exchange-rates");
        if (!active || !Array.isArray(items) || items.length === 0) return;
        const next: Record<string, number> = { ...DEFAULT_RATES };
        for (const item of items) {
          const parsed = Number(item.rate_to_usd);
          if (Number.isFinite(parsed) && parsed > 0) {
            next[item.currency_code.trim().toUpperCase()] = parsed;
          }
        }
        setRates(next);
      } catch {
        // Keep graceful fallback rates when API is offline
      }
    }
    loadRates();
    return () => {
      active = false;
    };
  }, []);

  const config: CurrencyConfig = {
    ...CURRENCY_MAP[currency],
    rateFromUsd: rates[currency] ?? CURRENCY_MAP[currency].rateFromUsd,
  };

  const formatLocal = useCallback(
    (amount: number | string, code?: string, decimals = 2): string => {
      const targetCode = ((code || currency).toUpperCase() as CurrencyCode);
      const cfg = CURRENCY_MAP[targetCode] ?? CURRENCY_MAP.USD;
      const numeric = Number(amount);
      if (!Number.isFinite(numeric)) return `${cfg.symbol}0`;
      const formatted = new Intl.NumberFormat(cfg.locale, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }).format(numeric);
      return `${cfg.symbol}${formatted}`;
    },
    [currency]
  );

  const formatConverted = useCallback(
    (amountUsd: number | string, decimals = 2): string => {
      const numeric = Number(amountUsd);
      if (!Number.isFinite(numeric)) return `${config.symbol}0`;
      const rate = rates[currency] ?? config.rateFromUsd;
      return formatLocal(numeric * rate, currency, decimals);
    },
    [config.rateFromUsd, config.symbol, currency, formatLocal, rates]
  );

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        config,
        rates,
        formatConverted,
        formatLocal,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error("useCurrency must be used within a CurrencyProvider");
  }
  return ctx;
}
