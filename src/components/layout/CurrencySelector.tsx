"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Globe, Check, ChevronDown } from "lucide-react";
import { cn, DISPLAY_CURRENCY_OPTIONS } from "@/lib/utils";
import { setDisplayCountryAction } from "@/server/actions/userActions";
import { useDisplayCountry, useSetDisplayCountry } from "./CurrencyContext";

/**
 * Compact currency picker for the top navbar. Lets members and coaches display
 * their SBC balances in any currency the platform supports; the choice is
 * persisted in the `sb_display_country` cookie via a server action.
 */
export function CurrencySelector() {
  const router = useRouter();
  const country = useDisplayCountry();
  const setCountry = useSetDisplayCountry();
  const [open, setOpen] = React.useState(false);
  const [, startTx] = React.useTransition();

  const current =
    DISPLAY_CURRENCY_OPTIONS.find((o) => o.country === country) ??
    DISPLAY_CURRENCY_OPTIONS[0];

  function choose(next: { country: string; code: string }) {
    setOpen(false);
    if (next.country === country) return;
    setCountry(next.country);
    startTx(async () => {
      await setDisplayCountryAction(next.country);
      router.refresh();
    });
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Select display currency"
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex h-10 items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-2.5 text-xs font-semibold text-white/80 transition hover:border-sherryblossom-gold/40 hover:bg-white/10 hover:text-white"
      >
        <Globe size={15} className="text-sherryblossom-gold" />
        <span>{current.code}</span>
        <ChevronDown
          size={13}
          className={cn("transition", open && "rotate-180")}
        />
      </button>

      {open ? (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div
            role="listbox"
            className="absolute right-0 top-full z-40 mt-2 max-h-80 w-56 overflow-y-auto rounded-2xl border border-white/10 bg-[#1a1024] shadow-2xl"
          >
            <div className="border-b border-white/10 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-white/50">
              Display currency
            </div>
            {DISPLAY_CURRENCY_OPTIONS.map((o) => {
              const active = o.country === country;
              return (
                <button
                  key={o.country}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => choose(o)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 border-b border-white/5 px-3 py-2.5 text-left text-xs transition hover:bg-white/5",
                    active && "bg-sherryblossom-gold/[0.08]",
                  )}
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-white">
                      {o.country}
                    </span>
                    <span className="block text-[10px] text-white/50">
                      {o.code}
                    </span>
                  </span>
                  {active ? (
                    <Check size={14} className="shrink-0 text-sherryblossom-gold" />
                  ) : null}
                </button>
              );
            })}
          </div>
        </>
      ) : null}
    </div>
  );
}
