"use client";

import {
  Coins,
  Wallet,
  Clock,
  History as HistoryIcon,
} from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
import { formatAPN, formatLocalCurrency } from "@/lib/utils";

interface Trend {
  value: number;
  direction: "up" | "down" | "flat";
}

interface BalanceCardsSectionProps {
  balance: number;
  taskBalance: number;
  pendingBalanceSum: number;
  historicalSum30d: number;
  availableTrend: Trend;
  historicalTrend: Trend;
  sparklineData: { label: string; value: number }[];
  /** Resolved display country; drives the dual-currency (USD + local) label. */
  country: string;
}

export function BalanceCardsSection({
  balance,
  taskBalance,
  pendingBalanceSum,
  historicalSum30d,
  availableTrend,
  historicalTrend,
  sparklineData,
  country,
}: BalanceCardsSectionProps) {
  return (
    <section>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Available Balance"
          value={formatLocalCurrency(Math.max(0, balance), country)}
          icon={<Wallet size={18} />}
          sublabel={formatAPN(balance)}
          valueClassName="text-gradient-gold"
          trend={availableTrend}
          tooltip="Spendable balance in your local currency. Use for tasks & withdrawals."
          sparklineData={sparklineData}
          sparklineColor="#FFC400"
        />
        <StatCard
          label="Task Balance"
          value={formatLocalCurrency(Math.max(0, taskBalance), country)}
          icon={<Coins size={18} />}
          iconColor="text-sherryblossom-pink"
          sublabel={formatAPN(taskBalance)}
          tooltip="Reserved for task submissions."
        />
        <StatCard
          label="Pending (Unpaid)"
          value={formatLocalCurrency(Math.max(0, pendingBalanceSum), country)}
          icon={<Clock size={18} />}
          iconColor="text-white/70"
          sublabel={formatAPN(pendingBalanceSum)}
          tooltip="Submitted earnings pending admin approval."
        />
        <StatCard
          label="30-Day Earned"
          value={formatLocalCurrency(Math.max(0, historicalSum30d), country)}
          icon={<HistoryIcon size={18} />}
          iconColor="text-sherryblossom-gold"
          sublabel={formatAPN(historicalSum30d)}
          tooltip="Total earned in the last 30 days."
          trend={historicalTrend}
        />
      </div>
    </section>
  );
}

export default BalanceCardsSection;
