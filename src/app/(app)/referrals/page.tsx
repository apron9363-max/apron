import Link from "next/link";
import { UserPlus, Gift, ArrowRight, Users, TrendingUp, Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatCard } from "@/components/ui/StatCard";
import { formatAPN, formatDateTime, dualCurrencyParts } from "@/lib/utils";
import { getDisplayCountry } from "@/lib/server/displayCountry";
import { buildReferralLink } from "@/lib/constants";
import { getCurrentUserDataAction } from "@/server/actions/userActions";

export const dynamic = "force-dynamic";

/** Stacked USD + local-currency sublabel used by the referral stat cards. */
function CurrencyStack({ usd, local }: { usd: string; local: string | null }) {
  return (
    <span className="flex flex-col gap-0.5">
      <span>≈ {usd}</span>
      {local ? <span>{local}</span> : null}
    </span>
  );
}

export default async function ReferralsPage() {
  const { user, earnings, referralSignupsCount, commissionTotals, referralLevel } =
    await getCurrentUserDataAction();
  if (!user) return null;

  const refEarnings = earnings.filter((e) => e.source === "referral");
  const totalRefBonus =
    commissionTotals.direct +
    commissionTotals.indirect +
    commissionTotals.coachOverride +
    commissionTotals.levelBonus +
    commissionTotals.levelCommission;
  const country = getDisplayCountry();
  const directParts = dualCurrencyParts(
    Math.max(0, commissionTotals.direct),
    country,
  );
  const indirectParts = dualCurrencyParts(
    Math.max(0, commissionTotals.indirect),
    country,
  );
  const coachParts = dualCurrencyParts(
    Math.max(0, commissionTotals.coachOverride),
    country,
  );
  const referralLink = buildReferralLink(user.name);
  const waLink = `https://wa.me/?text=${encodeURIComponent(`Join Sherryblossom & earn SBC coins! Use my referral link: ${referralLink}`)}`;
  const twLink = `https://twitter.com/intent/tweet?text=${encodeURIComponent(`Join Sherryblossom & earn SBC coins with my referral link: ${referralLink}`)}`;

  const lvl = referralLevel;
  const lvlPct = lvl.next
    ? Math.min(100, Math.round((lvl.progressHave / lvl.width) * 100))
    : 100;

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

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Direct commission"
          value={formatAPN(commissionTotals.direct)}
          valueClassName="text-2xl font-bold tracking-tight"
          sublabel={<CurrencyStack usd={directParts.usd} local={directParts.local} />}
          icon={<Gift size={18} />}
          iconColor="text-sherryblossom-gold"
          tooltip="Earned when your own referral code is used to register a new user."
        />
        <StatCard
          label="Indirect commission"
          value={formatAPN(commissionTotals.indirect)}
          valueClassName="text-2xl font-bold tracking-tight"
          sublabel={
            <CurrencyStack usd={indirectParts.usd} local={indirectParts.local} />
          }
          icon={<Gift size={18} />}
          iconColor="text-sky-300"
          tooltip="Earned when your referral link is used together with an indirect code."
        />
        <StatCard
          label="People referred"
          value={referralSignupsCount}
          valueClassName="text-2xl font-bold tracking-tight"
          sublabel="Joined with your link"
          icon={<Users size={18} />}
          iconColor="text-emerald-400"
          className="md:col-span-2 lg:col-span-1"
        />
      </div>

      {user.isCoach || commissionTotals.coachOverride > 0 ? (
        <StatCard
          label="Coach indirect override"
          value={formatAPN(commissionTotals.coachOverride)}
          valueClassName="text-2xl font-bold tracking-tight"
          sublabel={<CurrencyStack usd={coachParts.usd} local={coachParts.local} />}
          icon={<Gift size={18} />}
          iconColor="text-emerald-300"
          tooltip="Small override earned when a member uses an indirect code you supplied."
        />
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Referral level</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-sherryblossom-gold/30 bg-sherryblossom-gold/15 text-sherryblossom-gold">
              <TrendingUp size={22} />
            </span>
            <div>
              <div className="text-lg font-bold text-white">
                Level {lvl.level}
                <span className="ml-1 text-sm font-normal text-white/40">
                  / {lvl.maxLevel}
                </span>
              </div>
              <div className="text-xs text-white/50">
                {lvl.directCount} direct · {lvl.qualifiedDirects} with a paid
                plan · {lvl.width} wide
              </div>
            </div>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-2 rounded-full bg-sherryblossom-gold transition-all"
              style={{ width: `${lvlPct}%` }}
            />
          </div>

          {lvl.next ? (
            <>
              <p className="text-sm text-white/70">
                {lvl.level === 0
                  ? `Get ${lvl.width} direct referrals with an active paid plan to reach Level 1 — you have ${lvl.progressHave}.`
                  : `Get ${lvl.width} direct referrals that hold a paid plan and have reached Level ${lvl.level} to reach Level ${lvl.level + 1} — you have ${lvl.progressHave}.`}
              </p>
              <div className="flex flex-wrap gap-2 text-xs">
                {lvl.next.entryBonus > 0 ? (
                  <span className="rounded-full border border-fuchsia-300/30 bg-fuchsia-300/10 px-2.5 py-1 text-fuchsia-200">
                    +{formatAPN(lvl.next.entryBonus)} one-time bonus
                  </span>
                ) : null}
                {lvl.next.purchasePct > 0 ? (
                  <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-2.5 py-1 text-amber-200">
                    {(lvl.next.purchasePct * 100).toFixed(1)}% of downline plan
                    purchases
                  </span>
                ) : null}
                {lvl.next.planUpgrade ? (
                  <span className="rounded-full border border-emerald-300/30 bg-emerald-300/10 px-2.5 py-1 text-emerald-200">
                    Plan upgrade: {lvl.next.planUpgrade}
                  </span>
                ) : null}
              </div>
            </>
          ) : (
            <p className="text-sm text-emerald-300">
              You&apos;ve reached the top referral level.
            </p>
          )}
        </CardContent>
      </Card>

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
