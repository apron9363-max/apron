"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Coins,
  Copy,
  CheckCircle2,
  AlertCircle,
  Building2,
  CreditCard,
  Info,
  Clock,
  Sparkles,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import {
  formatAPN,
  formatDualCurrencyLine,
  formatDateTime,
  cn,
} from "@/lib/utils";
import { useDisplayCountry } from "@/components/layout/CurrencyContext";
import { getCurrentUserDataAction } from "@/server/actions/userActions";
import {
  getDepositConfigAction,
  requestDepositAction,
  listMyDepositsAction,
  type DepositConfig,
} from "@/server/actions/depositActions";
import type { DepositDoc, UserDoc } from "@/types";

export default function BuyCoinsPageClient() {
  const country = useDisplayCountry();
  const [user, setUser] = useState<UserDoc | null>(null);
  const [config, setConfig] = useState<DepositConfig | null>(null);
  const [deposits, setDeposits] = useState<DepositDoc[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [packageId, setPackageId] = useState<string>("");
  const [reference, setReference] = useState("");
  const [proof, setProof] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState("");
  const [submitOk, setSubmitOk] = useState(false);

  const [submitting, startSubmit] = useTransition();
  const [, startTx] = useTransition();

  const load = useCallback(function load() {
    startTx(async () => {
      const [uRes, cRes, dRes] = await Promise.all([
        getCurrentUserDataAction() as any,
        getDepositConfigAction(),
        listMyDepositsAction(),
      ]);
      setUser((uRes?.user ?? null) as UserDoc | null);
      if (cRes.ok) setConfig(cRes.config);
      setDeposits(Array.isArray(dRes.deposits) ? dRes.deposits : []);
      setLoaded(true);
    });
  }, [startTx]);

  useEffect(() => {
    load();
  }, [load]);

  const selected = config?.packages.find((p) => p.id === packageId) ?? null;
  const bank = config?.bank;
  const bankConfigured = !!bank && !!bank.bankName && !!bank.accountNumber;

  function copy(text: string, key: string) {
    navigator.clipboard?.writeText(text).then(
      () => {
        setCopied(key);
        setTimeout(() => setCopied(null), 1500);
      },
      () => {},
    );
  }

  function submit() {
    if (!selected) return;
    if (reference.trim().length < 3) {
      setSubmitError("Enter the reference/narration you used for the transfer.");
      return;
    }
    setSubmitError("");
    startSubmit(async () => {
      const res = await requestDepositAction({
        packageId: selected.id,
        reference: reference.trim(),
        proof: proof.trim() || undefined,
      });
      if (res.ok) {
        setSubmitOk(true);
        setReference("");
        setProof("");
        setPackageId("");
        load();
      } else {
        setSubmitError(res.error ?? "Unable to submit deposit. Please try again.");
      }
    });
  }

  if (!loaded || !user) {
    return (
      <Card>
        <CardContent className="text-sm text-white/70 py-8 text-center">
          Loading…
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-2">
        <Link href="/wallet" className="text-white/60 hover:text-white">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Coins size={20} className="text-sherryblossom-gold" /> Buy SherryBlossom Coin
          </h1>
          <p className="text-xs text-white/60 mt-0.5">
            Balance:{" "}
            <span className="text-white font-semibold">
              {formatAPN(user.balance)} · {formatDualCurrencyLine(user.balance, country)}
            </span>
          </p>
        </div>
      </div>

      <Card className="!border-sherryblossom-gold/30 !bg-gradient-to-br from-sherryblossom-purple/40 to-sherryblossom-pink/10">
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <Sparkles size={14} className="text-sherryblossom-gold" /> Choose a package
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {config?.packages.map((p) => {
              const active = packageId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setPackageId(p.id);
                    setSubmitOk(false);
                    setSubmitError("");
                  }}
                  className={cn(
                    "rounded-xl border px-3 py-4 text-left transition",
                    active
                      ? "border-sherryblossom-gold bg-sherryblossom-gold/15"
                      : "border-white/10 bg-white/5 hover:bg-white/10",
                  )}
                >
                  <div className="text-[10px] uppercase tracking-wide text-white/50">
                    {p.label}
                  </div>
                  <div
                    className={cn(
                      "mt-1 text-lg font-bold",
                      active ? "text-sherryblossom-gold" : "text-white",
                    )}
                  >
                    {formatAPN(p.coins)}
                  </div>
                  <div className="text-xs text-white/60 mt-0.5">
                    ₦{p.priceNgn.toLocaleString()}
                  </div>
                </button>
              );
            })}
          </div>
          {selected ? (
            <div className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3 text-xs flex items-center justify-between">
              <span className="text-white/70">You get</span>
              <span className="text-sherryblossom-gold font-bold text-sm">
                {formatAPN(selected.coins)} for ₦{selected.priceNgn.toLocaleString()}
              </span>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <Building2 size={14} className="text-sherryblossom-gold" /> Pay by bank transfer
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {!bankConfigured ? (
            <div className="rounded-xl border border-yellow-400/30 bg-yellow-500/10 text-yellow-200 p-3 text-xs flex items-start gap-2">
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              Platform payment account is not configured yet. Please contact support.
            </div>
          ) : (
            <div className="rounded-xl border border-sherryblossom-gold/30 bg-sherryblossom-gold/5 p-3 text-xs space-y-2">
              <BankRow label="Bank" value={bank!.bankName} onCopy={() => copy(bank!.bankName, "bank")} copied={copied === "bank"} />
              <BankRow label="Account number" value={bank!.accountNumber} mono onCopy={() => copy(bank!.accountNumber, "acct")} copied={copied === "acct"} />
              <BankRow label="Account name" value={bank!.accountName} onCopy={() => copy(bank!.accountName, "name")} copied={copied === "name"} />
            </div>
          )}
          <div className="rounded-xl border border-white/10 bg-black/20 p-3 text-[11px] text-white/60 flex items-start gap-2 leading-relaxed">
            <Info size={13} className="mt-0.5 shrink-0" />
            Transfer the exact package amount to the account above, then submit the bank
            reference/narration below. Coins are credited once an admin confirms your payment.
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Confirm your transfer</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input
            label="Transfer reference / narration"
            placeholder="e.g. TRF-2026-000123 or the name you used"
            value={reference}
            autoComplete="off"
            onChange={(e) => {
              setReference(e.target.value);
              setSubmitError("");
            }}
          />
          <Textarea
            rows={3}
            placeholder="Optional: sender name, bank, or any detail to help us match your payment…"
            value={proof}
            onChange={(e) => setProof(e.target.value)}
          />
        </CardContent>
      </Card>

      {submitOk ? (
        <div className="rounded-xl border border-green-400/40 bg-green-500/10 text-green-200 p-3 text-sm flex items-center gap-2">
          <CheckCircle2 size={16} />
          Deposit submitted. Your coins will be credited after admin confirmation.
        </div>
      ) : null}

      {submitError ? (
        <div className="rounded-xl border border-red-400/40 bg-red-500/10 text-red-200 p-3 text-sm flex items-start gap-2">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <div>{submitError}</div>
        </div>
      ) : null}

      <Button
        size="lg"
        loading={submitting}
        onClick={submit}
        disabled={!selected || !bankConfigured || submitting}
      >
        {submitting ? "Submitting…" : "I've paid — submit deposit"}
        <ArrowRight size={16} />
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <Clock size={14} className="text-sherryblossom-gold" /> My deposits
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {deposits.length === 0 ? (
            <div className="text-sm text-white/60 text-center py-6">
              No deposits yet.
            </div>
          ) : (
            deposits.slice(0, 10).map((d) => (
              <div
                key={d.id}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 border border-white/10 text-sherryblossom-gold">
                  <Coins size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <DepositPill status={d.status} />
                    <span className="text-[11px] text-white/50">
                      {formatDateTime(d.createdAt)}
                    </span>
                  </div>
                  <div className="text-xs text-white/50 mt-0.5 truncate">
                    Ref: {d.reference}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-white">
                    {formatAPN(d.coins)}
                  </div>
                  <div className="text-[11px] text-white/50">
                    ₦{d.amountNgn.toLocaleString()}
                  </div>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function BankRow({
  label,
  value,
  mono,
  onCopy,
  copied,
}: {
  label: string;
  value: string;
  mono?: boolean;
  onCopy: () => void;
  copied: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-white/60 flex items-center gap-1">
        <CreditCard size={12} /> {label}
      </span>
      <span className="flex items-center gap-2">
        <span className={cn("text-white", mono && "font-mono")}>{value}</span>
        <button
          type="button"
          onClick={onCopy}
          className="text-white/40 hover:text-sherryblossom-gold"
          aria-label={`Copy ${label}`}
        >
          {copied ? <CheckCircle2 size={12} className="text-green-300" /> : <Copy size={12} />}
        </button>
      </span>
    </div>
  );
}

function DepositPill({ status }: { status: DepositDoc["status"] }) {
  const cls =
    status === "approved"
      ? "bg-green-500/15 text-green-300 border border-green-400/30"
      : status === "rejected"
      ? "bg-red-500/15 text-red-300 border border-red-400/30"
      : "bg-sherryblossom-gold/15 text-sherryblossom-gold border border-sherryblossom-gold/30";
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-[10px] uppercase", cls)}>
      {status}
    </span>
  );
}
