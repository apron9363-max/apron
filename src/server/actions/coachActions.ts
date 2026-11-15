"use server";

import { verifySessionCookie } from "@/lib/server/session";
import { getCoach } from "@/lib/firestore";
import { SITE_URL } from "@/lib/constants";
import { resolveDisplayCountry } from "@/lib/utils";
import type { CoachDashboardData } from "@/types";

type CoachDashboardResult =
  | { ok: true; coach: CoachDashboardData; referralLink: string }
  | { ok: false; error: string };

/**
 * Returns the signed-in coach's profile and referral link.
 * Coach-only: any non-coach caller (regular user, admin, or unassigned
 * account) is blocked with an explicit error.
 */
export async function getCoachDashboardAction(): Promise<CoachDashboardResult> {
  const session = await verifySessionCookie();
  if (!session) {
    return { ok: false, error: "Not authenticated" };
  }
  if (session.role !== "coach") {
    return { ok: false, error: "Forbidden: coach access only" };
  }

  const coach = await getCoach(session.uid);
  if (!coach) {
    return { ok: false, error: "Coach account not found" };
  }
  if (coach.status !== "active") {
    return { ok: false, error: "Coach account is suspended" };
  }

  return {
    ok: true,
    coach: {
      name: coach.name,
      email: coach.email,
      phone: coach.phone,
      country: resolveDisplayCountry(coach.country, coach.phone),
      referralCode: coach.referralCode,
      referralsCount: coach.referralsCount ?? 0,
      balance: coach.balance ?? 0,
      taskBalance: coach.taskBalance ?? 0,
      status: coach.status,
      createdAt: coach.createdAt,
    },
    referralLink: `${SITE_URL}/register?ref=${coach.referralCode}`,
  };
}
