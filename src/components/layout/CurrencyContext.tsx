"use client";

import * as React from "react";
import { DEFAULT_COUNTRY } from "@/lib/constants";
import { normalizeDisplayCountry } from "@/lib/utils";

interface CurrencyContextValue {
  country: string;
  setCountry: (country: string) => void;
}

const CurrencyContext = React.createContext<CurrencyContextValue>({
  country: DEFAULT_COUNTRY,
  setCountry: () => {},
});

/**
 * Holds the signed-in member/coach's display-currency choice. Seeded from the
 * server (which reads the `sb_display_country` cookie) and updated immediately
 * when the navbar selector changes so every currency display re-renders without
 * a full reload.
 */
export function CurrencyProvider({
  initialCountry,
  children,
}: {
  initialCountry: string;
  children: React.ReactNode;
}) {
  const [country, setCountry] = React.useState(() =>
    normalizeDisplayCountry(initialCountry),
  );

  // Keep in sync when the server re-renders with a fresh value (router.refresh).
  React.useEffect(() => {
    setCountry(normalizeDisplayCountry(initialCountry));
  }, [initialCountry]);

  const value = React.useMemo(
    () => ({ country, setCountry }),
    [country],
  );

  return (
    <CurrencyContext.Provider value={value}>
      {children}
    </CurrencyContext.Provider>
  );
}

/** The country whose currency should be used to display SBC amounts. */
export function useDisplayCountry(): string {
  return React.useContext(CurrencyContext).country;
}

/** Update the display currency across the app (optimistic, client-side). */
export function useSetDisplayCountry(): (country: string) => void {
  return React.useContext(CurrencyContext).setCountry;
}
