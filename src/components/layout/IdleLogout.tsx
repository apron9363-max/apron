"use client";

import * as React from "react";
import { signOutClient } from "@/hooks/useFirebaseAuth";
import { IDLE_LOGOUT_MS } from "@/lib/constants";

const ACTIVITY_EVENTS = [
  "mousemove",
  "mousedown",
  "keydown",
  "scroll",
  "touchstart",
  "click",
] as const;

/** How often we re-check the idle deadline (timers are throttled in background tabs). */
const CHECK_INTERVAL_MS = 30_000;

/**
 * Signs the current user — member, coach or admin — out after
 * `IDLE_LOGOUT_MS` of inactivity. Mounted inside `AppShell`, so it covers
 * every authenticated surface. The deadline is also re-checked when the tab
 * regains focus, since browsers throttle timers in background tabs.
 */
export function IdleLogout() {
  React.useEffect(() => {
    let lastActivity = Date.now();
    let loggingOut = false;

    const markActive = () => {
      if (!loggingOut) lastActivity = Date.now();
    };

    const logout = async () => {
      if (loggingOut) return;
      loggingOut = true;
      try {
        await signOutClient();
      } catch {
        // Best effort — the redirect below still removes access.
      }
      window.location.href = "/login";
    };

    const check = () => {
      if (Date.now() - lastActivity >= IDLE_LOGOUT_MS) {
        void logout();
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") check();
    };

    for (const evt of ACTIVITY_EVENTS) {
      window.addEventListener(evt, markActive, { passive: true });
    }
    document.addEventListener("visibilitychange", onVisibility);
    const interval = window.setInterval(check, CHECK_INTERVAL_MS);

    return () => {
      for (const evt of ACTIVITY_EVENTS) {
        window.removeEventListener(evt, markActive);
      }
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(interval);
    };
  }, []);

  return null;
}
