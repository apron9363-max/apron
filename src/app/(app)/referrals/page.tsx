import Link from "next/link";
import { UserPlus, Gift, ArrowRight, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatCard } from "@/components/ui/StatCard";
import { formatAPN, formatDateTime, formatDualCurrencyLine } from "@/lib/utils";
import { getDisplayCountry } from "@/lib/server/displayCountry";
import { buildReferralLink } from "@/lib/constants";
import { getCurrentUserDataAction } from "@/server/actions/userActions";

export const dynamic = "force-dynamic";

export default async function ReferralsPage() {
  const { user, earnings, referralSignupsCount, commissionTotals } =
    await getCurrentUserDataAction();
  if (!user) return null;

  const refEarnings = earnings.filter((e) => e.source === "referral");
  const totalRefBonus =
    commissionTotals.direct +
    commissionTotals.indirect +
    commissionTotals.coachOverride;
  const country = getDisplayCountry();
  const referralLink = buildReferralLink(user.name);
  const waLink = `https://wa.me/?text=${encodeURIComponent(`Join Sherryblossom & earn SBC coins! Use my referral link: ${referralLink}`)}`;
  const twLink = `https://twitter.com/intent/tweet?text=${encodeURIComponent(`Join Sherryblossom & earn SBC coins with my referral link: ${referralLink}`)}`;

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-white">
          <UserPlus size={22} className="text-sherryblossom-gold" /> Referrals
        </h1>
        <p className="mt-1 text-sm text-white/60">
          Share your link. Earn SBC when friends join & verify their email.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard
          label="Direct commission"
          value={formatAPN(commissionTotals.direct)}
          sublabel={`≈ ${formatDualCurrencyLine(Math.max(0, commissionTotals.direct), country)}`}
          icon={<Gift size={18} />}
          iconColor="text-sherryblossom-gold"
          tooltip="Earned when your own referral code is used to register a new user."
        />
        <StatCard
          label="Indirect commission"
          value={formatAPN(commissionTotals.indirect)}
          sublabel={`≈ ${formatDualCurrencyLine(Math.max(0, commissionTotals.indirect), country)}`}
          icon={<Gift size={18} />}
          iconColor="text-sky-300"
          tooltip="Earned when your referral link is used together with an indirect code."
        />
        <StatCard
          label="People referred"
          value={referralSignupsCount}
          icon={<Users size={18} />}
          iconColor="text-emerald-400"
        />
      </div>

      {user.isCoach || commissionTotals.coachOverride > 0 ? (
        <StatCard
          label="Coach indirect override"
          value={formatAPN(commissionTotals.coachOverride)}
          sublabel={`≈ ${formatDualCurrencyLine(Math.max(0, commissionTotals.coachOverride), country)}`}
          icon={<Gift size={18} />}
          iconColor="text-emerald-300"
          tooltip="Small override earned when a member uses an indirect code you supplied."
        />
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Share your link</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm break-all text-white/90">
            {referralLink}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <a href={waLink} target="_blank" rel="noreferrer noopener">
              <Button variant="outline" className="w-full">
                WhatsApp
              </Button>
            </a>
            <a href={twLink} target="_blank" rel="noreferrer noopener">
              <Button variant="secondary" className="w-full">
                Twitter
              </Button>
            </a>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent referrals</CardTitle>
        </CardHeader>
        <CardContent>
          {refEarnings.length === 0 ? (
            <div className="text-sm text-white/60 text-center py-4">
              No referral bonuses yet. Bonuses are credited after the people you
              invite verify their email. Share your link to invite friends!
              <div className="mt-3">
                <Link href="/dashboard">
                  <Button size="sm">
                    Back to dashboard <ArrowRight size={14} />
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <ul className="space-y-3">
              {refEarnings.map((e) => (
                <li
                  key={e.id}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sherryblossom-gold/15 border border-sherryblossom-gold/30 text-sherryblossom-gold">
                    <Gift size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-white">
                      Referral bonus
                    </div>
                    <div className="text-xs text-white/50">
                      {formatDateTime(e.createdAt)}
                    </div>
                  </div>
                  <div className="text-sm font-semibold text-sherryblossom-gold">
                    +{formatAPN(e.amount)}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
