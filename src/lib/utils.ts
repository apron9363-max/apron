import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { v4 as uuidv4 } from "uuid";
import type { BalanceSnapshot } from "@/types";
import {
  APN_TO_NGN,
  COIN_SYMBOL,
  COUNTRY_CURRENCY,
  DEFAULT_COUNTRY,
  LOCAL_PER_USD,
} from "@/lib/constants";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNaira(amount: number): string {
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `₦${amount.toFixed(0)}`;
  }
}

export function formatAPN(amount: number): string {
  return `${amount.toFixed(2)} ${COIN_SYMBOL}`;
}

/**
 * Currencies a member or coach can choose to display amounts in. The USD
 * default comes first; the rest follow the supported country list.
 */
export const DISPLAY_CURRENCY_OPTIONS: { country: string; code: string }[] = [
  { country: DEFAULT_COUNTRY, code: COUNTRY_CURRENCY[DEFAULT_COUNTRY].code },
  ...Object.entries(COUNTRY_CURRENCY)
    .filter(([name]) => name !== DEFAULT_COUNTRY)
    .map(([country, c]) => ({ country, code: c.code })),
];

/**
 * Normalize a stored display-currency preference into a supported country name.
 * Accepts either a country name ("Nigeria") or a currency code ("NGN") and
 * falls back to the USD default (`DEFAULT_COUNTRY`).
 */
export function normalizeDisplayCountry(value?: string | null): string {
  const v = value?.trim();
  if (v) {
    if (COUNTRY_CURRENCY[v]) return v;
    const upper = v.toUpperCase();
    const byCode = Object.entries(COUNTRY_CURRENCY).find(
      ([, c]) => c.code === upper,
    );
    if (byCode) return byCode[0];
  }
  return DEFAULT_COUNTRY;
}

/**
 * Resolve the country a balance should be displayed in: the stored `country`
 * when recognised, otherwise inferred from the phone dial code (covers
 * accounts created before `country` was persisted). When neither is recognised
 * the USD fallback (`DEFAULT_COUNTRY`) is used.
 */
export function resolveDisplayCountry(
  country?: string | null,
  phone?: string | null,
): string {
  if (country && COUNTRY_CURRENCY[country]) return country;
  if (phone) {
    const digits = phone.replace(/[\s-]/g, "");
    const match = Object.entries(COUNTRY_CURRENCY).find(([, c]) =>
      digits.startsWith(c.dialCode),
    );
    if (match) return match[0];
  }
  return DEFAULT_COUNTRY;
}

/** SBC → USD, using the platform peg (1 SBC = ₦1) and the fixed NGN rate. */
export function apnToUsd(apnAmount: number): number {
  const ngn = apnAmount * APN_TO_NGN;
  return ngn / (LOCAL_PER_USD.NGN || 1);
}

/** SBC → the local currency of the given country. */
export function apnToLocal(apnAmount: number, country?: string | null): number {
  const resolved = resolveDisplayCountry(country);
  const { code } = COUNTRY_CURRENCY[resolved];
  return apnToUsd(apnAmount) * (LOCAL_PER_USD[code] ?? LOCAL_PER_USD.NGN);
}

/** SBC → the local currency of the given country, e.g. `₦18,510` or `GH₵1,200`. */
export function formatLocalCurrency(
  apnAmount: number,
  country?: string | null,
): string {
  const resolved = resolveDisplayCountry(country);
  const { code, locale, decimals } = COUNTRY_CURRENCY[resolved];
  return formatCurrencyAmount(apnToLocal(apnAmount, resolved), code, locale, decimals);
}

/**
 * Split an SBC amount's dual-currency label into its USD and local parts so a
 * card can stack them on separate lines. `local` is null when the display
 * currency is already USD (unknown-country fallback) to avoid duplication.
 */
export function dualCurrencyParts(
  apnAmount: number,
  country?: string | null,
): { usd: string; local: string | null } {
  const resolved = resolveDisplayCountry(country);
  const { code, locale, decimals } = COUNTRY_CURRENCY[resolved];
  const usd = formatCurrencyAmount(apnToUsd(apnAmount), "USD", "en-US", 2);
  // When the resolved currency is already USD (unknown country fallback), the
  // local amount would duplicate the USD amount — show it once.
  if (code === "USD") return { usd, local: null };
  const local = formatCurrencyAmount(
    apnToLocal(apnAmount, resolved),
    code,
    locale,
    decimals,
  );
  return { usd, local };
}

/**
 * Dual-currency (USD + local) label for an SBC amount, e.g. `$12.34 · ₦18,510`.
 * Both values derive from the fixed rates in `lib/constants.ts`.
 */
export function formatDualCurrencyLine(
  apnAmount: number,
  country?: string | null,
): string {
  const { usd, local } = dualCurrencyParts(apnAmount, country);
  return local ? `${usd} · ${local}` : usd;
}

export function formatCurrencyAmount(
  amount: number,
  code: string,
  locale: string,
  decimals = 2,
): string {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: code,
      maximumFractionDigits: decimals,
      minimumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${code} ${amount.toFixed(decimals)}`;
  }
}

export function formatDateTime(ms: number): string {
  try {
    return new Date(ms).toLocaleString("en-NG", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return new Date(ms).toISOString();
  }
}

export function generateReferralCode(length = 8): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.getRandomValues === "function"
  ) {
    const arr = new Uint32Array(length);
    crypto.getRandomValues(arr);
    for (let i = 0; i < length; i++) {
      out += chars[arr[i] % chars.length];
    }
  } else {
    for (let i = 0; i < length; i++) {
      out += chars[Math.floor(Math.random() * chars.length)];
    }
  }
  return out;
}

export function generateTransactionId(): string {
  const hex = uuidv4().replace(/-/g, "").slice(0, 16).toUpperCase();
  return `APN-${hex}`;
}

export function computeBalanceTrend(history: BalanceSnapshot[]): {
  value: number;
  direction: "up" | "down" | "flat";
} {
  if (!Array.isArray(history) || history.length < 2) {
    return { value: 0, direction: "flat" };
  }
  const sorted = history.slice().sort((a, b) => a.at - b.at);
  const mid = Math.floor(sorted.length / 2);
  const firstHalf = sorted.slice(0, Math.max(1, mid));
  const secondHalf = sorted.slice(Math.max(1, mid));
  const firstAvg =
    firstHalf.reduce((s, x) => s + x.balance, 0) / firstHalf.length;
  const secondAvg =
    secondHalf.reduce((s, x) => s + x.balance, 0) / secondHalf.length;
  if (firstAvg <= 0 && secondAvg <= 0) {
    return { value: 0, direction: "flat" };
  }
  if (firstAvg <= 0 && secondAvg > 0) {
    return { value: 100, direction: "up" };
  }
  const pct = ((secondAvg - firstAvg) / Math.abs(firstAvg)) * 100;
  const direction: "up" | "down" | "flat" =
    pct > 0.5 ? "up" : pct < -0.5 ? "down" : "flat";
  return { value: Number(pct.toFixed(1)), direction };
}

export function computeHistoricalTrend(
  history: BalanceSnapshot[],
  historicalSum30d: number,
): { value: number; direction: "up" | "down" | "flat" } {
  if (!Array.isArray(history) || history.length < 2) {
    return { value: 0, direction: "flat" };
  }
  const sorted = history.slice().sort((a, b) => a.at - b.at);
  const first = sorted[0].balance;
  const last = sorted[sorted.length - 1].balance;
  const delta = last - first;
  if (historicalSum30d <= 0 && delta <= 0) {
    return { value: 0, direction: "flat" };
  }
  const base = Math.max(historicalSum30d - delta, 1);
  const pct = (delta / base) * 100;
  const direction: "up" | "down" | "flat" =
    pct > 0.5 ? "up" : pct < -0.5 ? "down" : "flat";
  return { value: Number(pct.toFixed(1)), direction };
}

export function buildBalanceSparklineData(
  history: BalanceSnapshot[],
): { label: string; value: number }[] {
  return history
    .slice()
    .sort((a, b) => a.at - b.at)
    .map((x) => ({
      label: new Date(x.at).toLocaleDateString("en-NG", {
        day: "2-digit",
        month: "short",
      }),
      value: x.balance,
    }));
}
