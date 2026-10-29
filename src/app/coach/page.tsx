import { redirect } from "next/navigation";
import { CoachDashboard } from "./_components/CoachDashboard";
import { getCoachDashboardAction } from "@/server/actions/coachActions";

export const dynamic = "force-dynamic";

export default async function CoachPage() {
  const result = await getCoachDashboardAction();
  if (!result.ok) {
    // Suspended / missing coach accounts are bounced back to login.
    redirect("/login");
  }

  return (
    <CoachDashboard
      coach={result.coach}
      referralLink={result.referralLink}
    />
  );
}
