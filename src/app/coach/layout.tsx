import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/layout/AppShell";
import { verifySessionCookie } from "@/lib/server/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Coach · Sherryblossom",
};

export default async function CoachLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await verifySessionCookie();
  if (!session) redirect("/login");
  // Only registered coaches may access the coach dashboard. Everyone else
  // (regular users, admins, unassigned accounts) is redirected away.
  if (session.role !== "coach") redirect("/dashboard");

  return (
    <AppShell variant="admin">
      <div className="mx-auto w-full max-w-3xl">{children}</div>
    </AppShell>
  );
}
