"use server";

import { verifySessionCookie } from "@/lib/server/session";
import { getCoach, listCoaches } from "@/lib/firestore";
import { SITE_URL } from "@/lib/constants";
import { resolveDisplayCountry } from "@/lib/utils";
import type { CoachDashboardData } from "@/types";

type CoachDashboardResult =
  | { ok: true; coach: CoachDashboardData; referralLink: string }
  | { ok: false; error: string };

/**
 * Public directory of active coaches, used by the register page so a new
 * member can contact a coach to obtain a referral code. Deliberately returns
 * only non-sensitive fields (name, country, phone) and requires no session.
 */
export async function listPublicCoachesAction(): Promise<
  { name: string; country: string; phone: string }[]
> {
  try {
    const coaches = await listCoaches({ limit: 200 });
    return coaches
      .filter(
        (c) =>
          c.status === "active" &&
          typeof c.phone === "string" &&
          c.phone.trim().length > 0,
      )
      .map((c) => ({
        name: c.name,
        country: resolveDisplayCountry(c.country, c.phone),
        phone: c.phone,
      }));
  } catch {
    return [];
  }
}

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
