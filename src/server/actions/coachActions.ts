"use server";

import {
  listCoaches,
  createReferralRequest,
  listReferralCodesByOwner,
  listReferralRequests,
  getSettings,
} from "@/lib/firestore";
import { resolveDisplayCountry } from "@/lib/utils";
import {
  resolveReferralCodePackages,
  findReferralCodePackage,
  type ReferralCodePackage,
} from "@/lib/constants";
import { verifySessionCookie } from "@/lib/server/session";
import {
  requestReferralCodePackSchema,
  type RequestReferralCodePackInput,
} from "@/lib/validations/schemas";
import type { ReferralCodeDoc, ReferralRequestDoc } from "@/types";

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

export interface CoachReferralState {
  /** Packs a coach can buy (admin-configured). */
  packages: ReferralCodePackage[];
  /** Codes the coach owns (issued from fulfilled requests). */
  codes: ReferralCodeDoc[];
  /** The coach's requests, newest first. */
  requests: ReferralRequestDoc[];
  directRemaining: number;
  indirectRemaining: number;
  directUsed: number;
  indirectUsed: number;
}

/**
 * Load the coach's referral-code dashboard: purchasable packs, issued codes and
 * the status of pending requests. Coaches only — members are turned away.
 */
export async function getMyReferralCodeStateAction(): Promise<
  { ok: true; data: CoachReferralState } | { ok: false; error: string }
> {
  const session = await verifySessionCookie();
  if (!session || session.role !== "coach") {
    return { ok: false, error: "Only coaches can access referral codes." };
  }
  try {
    const [settings, codes, requests] = await Promise.all([
      getSettings(),
      listReferralCodesByOwner(session.uid),
      listReferralRequests({ coachUid: session.uid }),
    ]);
    const packages = resolveReferralCodePackages(settings?.referralCodePackages);
    const count = (type: ReferralCodeDoc["type"], status: ReferralCodeDoc["status"]) =>
      codes.filter((c) => c.type === type && c.status === status).length;
    return {
      ok: true,
      data: {
        packages,
        codes,
        requests,
        directRemaining: count("direct", "active"),
        indirectRemaining: count("indirect", "active"),
        directUsed: count("direct", "used"),
        indirectUsed: count("indirect", "used"),
      },
    };
  } catch {
    return { ok: false, error: "Unable to load referral codes." };
  }
}

/**
 * A coach asks to buy a pack of referral codes. The request lands in the admin
 * queue as "pending"; an admin confirms the payment and then sends the codes.
 */
export async function requestReferralCodePackAction(
  input: RequestReferralCodePackInput,
): Promise<{ ok: true; requestId: string } | { ok: false; error: string }> {
  const session = await verifySessionCookie();
  if (!session || session.role !== "coach") {
    return { ok: false, error: "Only coaches can request referral codes." };
  }
  const parsed = requestReferralCodePackSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid request." };
  }
  const settings = await getSettings();
  const pkg = findReferralCodePackage(
    parsed.data.packageId,
    settings?.referralCodePackages,
  );
  if (!pkg) {
    return { ok: false, error: "That package is no longer available." };
  }
  const now = Date.now();
  const req = await createReferralRequest({
    coachUid: session.uid,
    coachName: session.name ?? session.email,
    coachEmail: session.email,
    packageId: pkg.id,
    packageLabel: pkg.label,
    priceNgn: pkg.priceNgn,
    codeCount: pkg.codeCount,
    type: parsed.data.type,
    status: "pending",
    note: parsed.data.note?.trim() || undefined,
    createdAt: now,
    updatedAt: now,
  });
  return { ok: true, requestId: req.id };
}
