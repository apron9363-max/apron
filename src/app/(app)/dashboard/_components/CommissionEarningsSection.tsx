import { Gift, Link2, Users, Crown, Sparkles, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { formatAPN, formatDualCurrencyLine, cn } from "@/lib/utils";
import type { ReferralCommissionTotals } from "@/types";

interface CommissionEarningsSectionProps {
  totals: ReferralCommissionTotals;
  /** Coaches also earn the small override on indirect codes they supply. */
  isCoach: boolean;
  /** Resolved display country; drives the dual-currency (USD + local) label. */
  country: string;
}

type CommissionRow = {
  key: string;
  label: string;
  sub: string;
  value: number;
  icon: React.ReactNode;
  color: string;
};

export function CommissionEarningsSection({
  totals,
  isCoach,
  country,
}: CommissionEarningsSectionProps) {
  const rows: CommissionRow[] = [
    {
      key: "direct",
      label: "Direct commission",
      sub: "Your own referral code registered a new user.",
      value: totals.direct,
      icon: <Users size={16} />,
      color: "text-sherryblossom-gold",
    },
    {
      key: "indirect",
      label: "Indirect commission",
      sub: "Your referral link was used together with an indirect code.",
      value: totals.indirect,
      icon: <Link2 size={16} />,
      color: "text-sky-300",
    },
  ];

  if (totals.levelBonus > 0) {
    rows.push({
      key: "level-bonus",
      label: "Level bonus",
      sub: "One-time bonus for reaching a new downline level.",
      value: totals.levelBonus,
      icon: <Sparkles size={16} />,
      color: "text-fuchsia-300",
    });
  }

  if (totals.levelCommission > 0) {
    rows.push({
      key: "level-commission",
      label: "Level commission",
      sub: "A share of downline plan purchases matched to your level.",
      value: totals.levelCommission,
      icon: <TrendingUp size={16} />,
      color: "text-amber-300",
    });
  }

  if (isCoach || totals.coachOverride > 0) {
    rows.push({
      key: "coach-override",
      label: "Coach indirect override",
      sub: "Small override for an indirect code you supplied to a member.",
      value: totals.coachOverride,
      icon: <Crown size={16} />,
      color: "text-emerald-300",
    });
  }

  const total = rows.reduce((sum, r) => sum + r.value, 0);

  return (
    <section>
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Commission earnings</CardTitle>
            <p className="mt-0.5 text-sm text-white/60">
              Referral commissions split by direct and indirect.
            </p>
          </div>
          <Gift size={20} className="text-sherryblossom-gold" />
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {rows.map((r) => (
            <div
              key={r.key}
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2.5"
            >
              <span
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/5",
                  r.color,
                )}
              >
                {r.icon}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-white">{r.label}</div>
                <div className="text-xs text-white/50">{r.sub}</div>
              </div>
              <div className="shrink-0 text-right">
                <div className={cn("text-sm font-semibold", r.color)}>
                  +{formatAPN(r.value)}
                </div>
                <div className="text-[10px] text-white/40">
                  {formatDualCurrencyLine(Math.max(0, r.value), country)}
                </div>
              </div>
            </div>
          ))}
          <div className="flex items-center justify-between rounded-xl border border-sherryblossom-gold/20 bg-sherryblossom-gold/10 px-3 py-2">
            <span className="text-xs uppercase tracking-wide text-white/60">
              Total commission
            </span>
            <span className="text-sm font-semibold text-sherryblossom-gold">
              {formatAPN(total)}
            </span>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

export default CommissionEarningsSection;
