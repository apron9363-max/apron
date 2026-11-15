"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, Check, LogOut, Users, Share2, Wallet, Coins } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatCard } from "@/components/ui/StatCard";
import { formatAPN, formatDateTime, formatDualCurrencyLine } from "@/lib/utils";
import type { CoachDashboardData } from "@/types";

interface CoachDashboardProps {
  coach: CoachDashboardData;
  referralLink: string;
}

export function CoachDashboard({ coach, referralLink }: CoachDashboardProps) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard unavailable
    }
  }

  async function handleLogout() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Welcome, {coach.name}
          </h1>
          <p className="mt-1 text-sm text-white/60">
            Share your referral link to invite new users to Sherryblossom.
          </p>
        </div>
        <Button variant="outline" onClick={handleLogout} loading={signingOut}>
          <LogOut size={16} /> Logout
        </Button>
      </div>

      <Card>
        <CardHeader className="flex-row items-center gap-2">
          <Share2 size={16} className="text-sherryblossom-gold" />
          <CardTitle className="text-base">Your referral link</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              readOnly
              value={referralLink}
              aria-label="Referral link"
              className="input-base w-full text-sm"
            />
            <Button onClick={handleCopy} className="sm:w-auto">
              {copied ? (
                <>
                  <Check size={16} /> Copied
                </>
              ) : (
                <>
                  <Copy size={16} /> Copy
                </>
              )}
            </Button>
          </div>
          <div className="text-sm text-white/60">
            Referral code:{" "}
            <code className="rounded-md bg-white/10 px-2 py-0.5 text-sherryblossom-gold">
              {coach.referralCode}
            </code>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        <StatCard
          label="Referral Earnings"
          value={formatAPN(coach.balance)}
          icon={<Wallet size={18} />}
          sublabel={`≈ ${formatDualCurrencyLine(Math.max(0, coach.balance), coach.country)}`}
          valueClassName="text-gradient-gold"
          tooltip="Commission earned from users you referred."
        />
        <StatCard
          label="Task Balance"
          value={formatAPN(coach.taskBalance)}
          icon={<Coins size={18} />}
          iconColor="text-sherryblossom-pink"
          sublabel={`≈ ${formatDualCurrencyLine(Math.max(0, coach.taskBalance), coach.country)}`}
          tooltip="Commission reserved for tasks."
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center gap-2">
            <Users size={16} className="text-sherryblossom-gold" />
            <CardTitle className="text-base">Referrals</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white">
              {coach.referralsCount}
            </div>
            <p className="mt-1 text-xs text-white/50">
              Users who registered with your code.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Account</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-white/50">Email</span>
              <span className="truncate text-white/90">{coach.email}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-white/50">Phone</span>
              <span className="text-white/90">{coach.phone}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-white/50">Status</span>
              <span className="capitalize text-emerald-300">{coach.status}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-white/50">Joined</span>
              <span className="text-white/90">
                {formatDateTime(coach.createdAt)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
