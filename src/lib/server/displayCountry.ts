import { cookies } from "next/headers";
import { DEFAULT_COUNTRY, DISPLAY_COUNTRY_COOKIE } from "@/lib/constants";
import { normalizeDisplayCountry } from "@/lib/utils";

/** One year — the currency preference is long-lived. */
export const DISPLAY_COUNTRY_MAX_AGE = 60 * 60 * 24 * 365;

/**
 * The country whose currency the signed-in member/coach chose to display
 * amounts in. Reads the `sb_display_country` cookie, falling back to the USD
 * default (`DEFAULT_COUNTRY`) when the preference is unset or unrecognised.
 */
export function getDisplayCountry(): string {
  try {
    const raw = cookies().get(DISPLAY_COUNTRY_COOKIE)?.value;
    return normalizeDisplayCountry(raw);
  } catch {
    return DEFAULT_COUNTRY;
  }
}

/** Persist the chosen display currency and return the normalized country. */
export function setDisplayCountry(country: string): string {
  const normalized = normalizeDisplayCountry(country);
  cookies().set(DISPLAY_COUNTRY_COOKIE, normalized, {
    maxAge: DISPLAY_COUNTRY_MAX_AGE,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
  return normalized;
}
