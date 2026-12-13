import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { verifySessionCookie } from "@/lib/server/session";
import { getDisplayCountry } from "@/lib/server/displayCountry";
import { ensureCoachProfileDoc } from "@/lib/firestore";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Sherryblossom · Your Dashboard",
};

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await verifySessionCookie();
  if (!session) redirect("/login");
  if (session.status === "banned") redirect("/blocked");
  if (!session.emailVerified) redirect("/verify");
  // Coaches share the same member dashboard, so make sure their mirror profile
  // document exists (backfills coaches created before the mirror was added).
  if (session.role === "coach") {
    await ensureCoachProfileDoc(session.uid);
  }

  return (
    <AppShell variant="app" displayCountry={getDisplayCountry()}>
      {children}
    </AppShell>
  );
}
