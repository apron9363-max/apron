"use server";

import { listCoaches } from "@/lib/firestore";
import { resolveDisplayCountry } from "@/lib/utils";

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
