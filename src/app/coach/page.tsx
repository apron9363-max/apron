import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/**
 * Coaches now share the full member dashboard. This legacy route simply
 * forwards coaches (and anyone else who lands here) to /dashboard.
 */
export default function CoachPage() {
  redirect("/dashboard");
}
