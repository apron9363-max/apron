"use client";

import { useEffect, useState, useTransition } from "react";
import {
  Save,
  RefreshCw,
  Sparkles,
  FileText,
  Banknote,
  Shield,
  Wallet,
  Plus,
  Trash2,
  Settings as SettingsIcon,
  Crown,
  KeyRound,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { FormAlert } from "@/components/ui/Form";
import {
  adminGetReferralBonusAction,
  adminUpdateSettingsAction,
} from "@/server/actions/adminActions";
import {
  DEPOSIT_PACKAGES,
  REFERRAL_CODE_PACKAGES,
  DEFAULT_REFERRAL_LEVELS,
  REFERRAL_MAX_LEVEL_DEFAULT,
} from "@/lib/constants";
import { formatDateTime, cn } from "@/lib/utils";
import type { ReferralLevelConfig, SettingsDoc } from "@/types";

type PkgRow = { id: string; label: string; price: string; coins: string };

function toPkgRows(
  list?: Array<{ id: string; label: string; priceNgn: number; coins: number }> | null,
): PkgRow[] {
  const src = Array.isArray(list) && list.length > 0 ? list : DEPOSIT_PACKAGES;
  return src.map((p) => ({
    id: p.id,
    label: p.label,
    price: String(p.priceNgn),
    coins: String(p.coins),
  }));
}

type RefPkgRow = { id: string; label: string; price: string; count: string };

function toRefPkgRows(
  list?:
    | Array<{ id: string; label: string; priceNgn: number; codeCount: number }>
    | null,
): RefPkgRow[] {
  const src =
    Array.isArray(list) && list.length > 0 ? list : REFERRAL_CODE_PACKAGES;
  return src.map((p) => ({
    id: p.id,
    label: p.label,
    price: String(p.priceNgn),
    count: String(p.codeCount),
  }));
}

type LevelRow = { entryBonus: string; purchasePct: string; planUpgrade: string };

function toLevelRows(list?: ReferralLevelConfig[] | null): LevelRow[] {
  const src =
    Array.isArray(list) && list.length > 0 ? list : DEFAULT_REFERRAL_LEVELS;
  return src.map((l) => ({
    entryBonus: String(l.entryBonus ?? 0),
    purchasePct: String(l.purchasePct ?? 0),
    planUpgrade: l.planUpgrade ?? "",
  }));
}

type FormState = {
  referralBonus: string;
  indirectReferralBonus: string;
  coachIndirectBonus: string;
  withdrawalFeePct: string;
  withdrawalProcessingFeePct: string;
  minWithdrawal: string;
  maxWithdrawal: string;
  duplicateWithdrawalWindowMs: string;
  maxBankAccounts: string;
  depositBankName: string;
  depositBankAccountNumber: string;
  depositBankAccountName: string;
  note: string;
};

const DEFAULTS: FormState = {
  referralBonus: "500",
  indirectReferralBonus: "250",
  coachIndirectBonus: "100",
  withdrawalFeePct: "0.05",
  withdrawalProcessingFeePct: "0.01",
  minWithdrawal: "1000",
  maxWithdrawal: "500000",
  duplicateWithdrawalWindowMs: "60000",
  maxBankAccounts: "5",
  depositBankName: "",
  depositBankAccountNumber: "",
  depositBankAccountName: "",
  note: "",
};

export default function AdminSettingsClient() {
  const [form, setForm] = useState<FormState>(DEFAULTS);
  const [initial, setInitial] = useState<FormState>(DEFAULTS);
  const [pkgs, setPkgs] = useState<PkgRow[]>([]);
  const [initialPkgs, setInitialPkgs] = useState<PkgRow[]>([]);
  const [refPkgs, setRefPkgs] = useState<RefPkgRow[]>([]);
  const [initialRefPkgs, setInitialRefPkgs] = useState<RefPkgRow[]>([]);
  const [levels, setLevels] = useState<LevelRow[]>([]);
  const [initialLevels, setInitialLevels] = useState<LevelRow[]>([]);
  const [maxLevel, setMaxLevel] = useState(String(REFERRAL_MAX_LEVEL_DEFAULT));
  const [initialMaxLevel, setInitialMaxLevel] = useState(
    String(REFERRAL_MAX_LEVEL_DEFAULT),
  );
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [updatedBy, setUpdatedBy] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [, startTx] = useTransition();
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  function load() {
    setLoading(true);
    startTx(async () => {
      const res = (await adminGetReferralBonusAction()) as any;
      if (res.ok) {
        const s = (res.settings ?? {}) as SettingsDoc;
        const next: FormState = {
          referralBonus: String(s.referralBonus ?? DEFAULTS.referralBonus),
          indirectReferralBonus: String(
            s.indirectReferralBonus ?? DEFAULTS.indirectReferralBonus,
          ),
          coachIndirectBonus: String(
            s.coachIndirectBonus ?? DEFAULTS.coachIndirectBonus,
          ),
          withdrawalFeePct: String(s.withdrawalFeePct ?? DEFAULTS.withdrawalFeePct),
          withdrawalProcessingFeePct: String(
            s.withdrawalProcessingFeePct ?? DEFAULTS.withdrawalProcessingFeePct,
          ),
          minWithdrawal: String(s.minWithdrawal ?? DEFAULTS.minWithdrawal),
          maxWithdrawal: String(s.maxWithdrawal ?? DEFAULTS.maxWithdrawal),
          duplicateWithdrawalWindowMs: String(
            s.duplicateWithdrawalWindowMs ?? DEFAULTS.duplicateWithdrawalWindowMs,
          ),
          maxBankAccounts: String(s.maxBankAccounts ?? DEFAULTS.maxBankAccounts),
          depositBankName: String(s.depositBankName ?? DEFAULTS.depositBankName),
          depositBankAccountNumber: String(
            s.depositBankAccountNumber ?? DEFAULTS.depositBankAccountNumber,
          ),
          depositBankAccountName: String(
            s.depositBankAccountName ?? DEFAULTS.depositBankAccountName,
          ),
          note: "",
        };
        setForm(next);
        setInitial(next);
        const nextPkgs = toPkgRows(s.depositPackages);
        setPkgs(nextPkgs);
        setInitialPkgs(nextPkgs);
        const nextRefPkgs = toRefPkgRows(s.referralCodePackages);
        setRefPkgs(nextRefPkgs);
        setInitialRefPkgs(nextRefPkgs);
        const nextLevels = toLevelRows(s.referralLevels);
        setLevels(nextLevels);
        setInitialLevels(nextLevels);
        setMaxLevel(String(s.referralMaxLevel ?? REFERRAL_MAX_LEVEL_DEFAULT));
        setInitialMaxLevel(
          String(s.referralMaxLevel ?? REFERRAL_MAX_LEVEL_DEFAULT),
        );
        setUpdatedAt(s.updatedAt ?? null);
        setUpdatedBy(s.updatedBy ?? null);
      }
      setLoading(false);
    });
  }
  useEffect(load, []);

  const dirty =
    form.referralBonus !== initial.referralBonus ||
    form.indirectReferralBonus !== initial.indirectReferralBonus ||
    form.coachIndirectBonus !== initial.coachIndirectBonus ||
    form.withdrawalFeePct !== initial.withdrawalFeePct ||
    form.withdrawalProcessingFeePct !== initial.withdrawalProcessingFeePct ||
    form.minWithdrawal !== initial.minWithdrawal ||
    form.maxWithdrawal !== initial.maxWithdrawal ||
    form.duplicateWithdrawalWindowMs !== initial.duplicateWithdrawalWindowMs ||
    form.maxBankAccounts !== initial.maxBankAccounts ||
    form.depositBankName !== initial.depositBankName ||
    form.depositBankAccountNumber !== initial.depositBankAccountNumber ||
    form.depositBankAccountName !== initial.depositBankAccountName ||
    JSON.stringify(pkgs) !== JSON.stringify(initialPkgs) ||
    JSON.stringify(refPkgs) !== JSON.stringify(initialRefPkgs) ||
    JSON.stringify(levels) !== JSON.stringify(initialLevels) ||
    maxLevel !== initialMaxLevel;

  const validation = validate(form, pkgs, refPkgs, levels, maxLevel);

  async function handleSave() {
    if (!validation.ok) {
      setToast({ ok: false, message: validation.errors.join(" · ") });
      return;
    }
    setSaving(true);
    const payload: any = {};
    (["referralBonus", "indirectReferralBonus", "coachIndirectBonus", "withdrawalFeePct", "withdrawalProcessingFeePct",
      "minWithdrawal", "maxWithdrawal", "duplicateWithdrawalWindowMs", "maxBankAccounts"] as const).forEach(
      (k) => {
        if (form[k] !== initial[k]) payload[k] = Number(form[k]);
      },
    );
    if (form.note.trim()) payload.note = form.note.trim();
    (["depositBankName", "depositBankAccountNumber", "depositBankAccountName"] as const).forEach(
      (k) => {
        if (form[k] !== initial[k]) payload[k] = form[k].trim();
      },
    );
    if (JSON.stringify(pkgs) !== JSON.stringify(initialPkgs)) {
      payload.depositPackages = pkgs.map((r) => ({
        id: r.id,
        label: r.label.trim(),
        priceNgn: Number(r.price),
        coins: Number(r.coins),
      }));
    }
    if (JSON.stringify(refPkgs) !== JSON.stringify(initialRefPkgs)) {
      payload.referralCodePackages = refPkgs.map((r) => ({
        id: r.id,
        label: r.label.trim(),
        priceNgn: Number(r.price),
        codeCount: Number(r.count),
      }));
    }
    if (JSON.stringify(levels) !== JSON.stringify(initialLevels)) {
      payload.referralLevels = levels.map((r, i) => ({
        level: i + 1,
        entryBonus: Number(r.entryBonus),
        purchasePct: Number(r.purchasePct),
        ...(r.planUpgrade.trim() ? { planUpgrade: r.planUpgrade.trim() } : {}),
      }));
    }
    if (maxLevel !== initialMaxLevel) {
      payload.referralMaxLevel = Number(maxLevel);
    }
    const res = (await adminUpdateSettingsAction(payload)) as any;
    setSaving(false);
    if (res.ok) {
      setToast({ ok: true, message: "Settings saved. Audit log entry created." });
      load();
    } else {
      setToast({ ok: false, message: res.error ?? "Failed to save settings." });
    }
    setTimeout(() => setToast(null), 4500);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <SettingsIcon size={20} className="text-sherryblossom-gold" />
            Platform settings
          </h1>
          <p className="mt-1 text-sm text-white/60">
            Adjust platform-wide constants. Every save writes an admin audit log entry.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {updatedAt ? (
            <div className="text-[11px] text-white/50">
              Last saved {formatDateTime(updatedAt)}
              {updatedBy ? <> by <span className="font-mono text-white/70">{updatedBy.slice(0, 8)}…</span></> : null}
            </div>
          ) : null}
          <Button size="sm" variant="outline" onClick={load}>
            <RefreshCw size={12} /> Reload
          </Button>
          <Button
            size="sm"
            onClick={handleSave}
            loading={saving || loading}
            disabled={!dirty || !validation.ok}
          >
            <Save size={14} /> Save changes
          </Button>
        </div>
      </div>

      {toast ? (
        <FormAlert
          variant={toast.ok ? "success" : "error"}
          onDismiss={() => setToast(null)}
        >
          {toast.message}
        </FormAlert>
      ) : null}

      {!validation.ok && validation.errors.length > 0 ? (
        <FormAlert variant="warning">
          <ul className="list-disc list-inside space-y-0.5">
            {validation.errors.map((e, idx) => (
              <li key={idx}>{e}</li>
            ))}
          </ul>
        </FormAlert>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sherryblossom-gold/10 border border-sherryblossom-gold/30 text-sherryblossom-gold">
              <Sparkles size={16} />
            </span>
            <div>
              <CardTitle>Referral & bonuses</CardTitle>
              <p className="mt-0.5 text-xs text-white/60">
                Earned when a referred user first subscribes.
              </p>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <NumField
              label="Referral bonus (SBC)"
              sub="Direct (level-1): credited to referrer on referee's first purchase."
              value={form.referralBonus}
              onChange={(v) => setForm({ ...form, referralBonus: v })}
            />
            <NumField
              label="Indirect referral bonus (SBC)"
              sub="Level-2: credited to the member whose referral link brought in the new user (indirect code). Usually lower than the direct bonus."
              value={form.indirectReferralBonus}
              onChange={(v) => setForm({ ...form, indirectReferralBonus: v })}
            />
            <NumField
              label="Coach indirect override (SBC)"
              sub="Small extra credited to the coach who supplied the indirect code used by a member's link."
              value={form.coachIndirectBonus}
              onChange={(v) => setForm({ ...form, coachIndirectBonus: v })}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 border border-white/10 text-sherryblossom-pink">
              <Banknote size={16} />
            </span>
            <div>
              <CardTitle>Withdrawal limits & fees</CardTitle>
              <p className="mt-0.5 text-xs text-white/60">
                Platform and processing fees apply to every payout.
              </p>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <NumField
                label="Platform fee %"
                sub="e.g. 0.05 = 5% of the requested amount."
                decimals
                value={form.withdrawalFeePct}
                onChange={(v) => setForm({ ...form, withdrawalFeePct: v })}
              />
              <NumField
                label="Processing fee %"
                sub="Paid to the underlying bank processor."
                decimals
                value={form.withdrawalProcessingFeePct}
                onChange={(v) => setForm({ ...form, withdrawalProcessingFeePct: v })}
              />
              <NumField
                label="Minimum withdrawal (NGN)"
                sub="Requests below this amount are rejected."
                value={form.minWithdrawal}
                onChange={(v) => setForm({ ...form, minWithdrawal: v })}
              />
              <NumField
                label="Maximum withdrawal (NGN)"
                sub="Single-request ceiling."
                value={form.maxWithdrawal}
                onChange={(v) => setForm({ ...form, maxWithdrawal: v })}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <NumField
                label="Duplicate window (ms)"
                sub="Prevent identical (user, amount, bank) requests within this window."
                value={form.duplicateWithdrawalWindowMs}
                onChange={(v) => setForm({ ...form, duplicateWithdrawalWindowMs: v })}
              />
              <NumField
                label="Max bank accounts / user"
                sub="Users can add and remove accounts up to this cap."
                value={form.maxBankAccounts}
                onChange={(v) => setForm({ ...form, maxBankAccounts: v })}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sherryblossom-gold/10 border border-sherryblossom-gold/30 text-sherryblossom-gold">
              <Wallet size={16} />
            </span>
            <div>
              <CardTitle>Coin deposit account</CardTitle>
              <p className="mt-0.5 text-xs text-white/60">
                The bank account users transfer to when buying SherryBlossom Coin.
              </p>
            </div>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <TextField
              label="Bank name"
              sub="e.g. Access Bank"
              value={form.depositBankName}
              onChange={(v) => setForm({ ...form, depositBankName: v })}
            />
            <TextField
              label="Account number"
              sub="10 digits"
              value={form.depositBankAccountNumber}
              onChange={(v) => setForm({ ...form, depositBankAccountNumber: v })}
            />
            <TextField
              label="Account name"
              sub="As registered on the account"
              value={form.depositBankAccountName}
              onChange={(v) => setForm({ ...form, depositBankAccountName: v })}
            />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sherryblossom-gold/10 border border-sherryblossom-gold/30 text-sherryblossom-gold">
              <Crown size={16} />
            </span>
            <div>
              <CardTitle>Coin packages</CardTitle>
              <p className="mt-0.5 text-xs text-white/60">
                Fixed amounts users can buy. 1 SBC = ₦1, so coins usually equal the price.
              </p>
            </div>
            <div className="ml-auto">
              <Button
                size="xs"
                variant="outline"
                onClick={() =>
                  setPkgs([
                    ...pkgs,
                    {
                      id: `pkg-${Math.random().toString(36).slice(2, 8)}`,
                      label: "New package",
                      price: "",
                      coins: "",
                    },
                  ])
                }
              >
                <Plus size={12} /> Add package
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {pkgs.length === 0 ? (
              <div className="text-xs text-white/50 py-4 text-center">
                No packages configured yet.
              </div>
            ) : (
              pkgs.map((row, i) => (
                <div
                  key={row.id}
                  className="grid grid-cols-1 gap-2 md:grid-cols-[1.2fr_1fr_1fr_auto] md:items-end rounded-xl border border-white/10 bg-white/[0.03] p-3"
                >
                  <Input
                    label="Label"
                    value={row.label}
                    onChange={(e) =>
                      setPkgs(
                        pkgs.map((r, idx) =>
                          idx === i ? { ...r, label: e.target.value } : r,
                        ),
                      )
                    }
                  />
                  <Input
                    label="Price (₦)"
                    inputMode="numeric"
                    value={row.price}
                    onChange={(e) =>
                      setPkgs(
                        pkgs.map((r, idx) =>
                          idx === i
                            ? { ...r, price: e.target.value.replace(/[^0-9]/g, "") }
                            : r,
                        ),
                      )
                    }
                  />
                  <Input
                    label="Coins (SBC)"
                    inputMode="numeric"
                    value={row.coins}
                    onChange={(e) =>
                      setPkgs(
                        pkgs.map((r, idx) =>
                          idx === i
                            ? { ...r, coins: e.target.value.replace(/[^0-9]/g, "") }
                            : r,
                        ),
                      )
                    }
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label="Remove package"
                    onClick={() => setPkgs(pkgs.filter((_, idx) => idx !== i))}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sherryblossom-gold/10 border border-sherryblossom-gold/30 text-sherryblossom-gold">
              <KeyRound size={16} />
            </span>
            <div>
              <CardTitle>Referral code packs</CardTitle>
              <p className="mt-0.5 text-xs text-white/60">
                Packs coaches can buy. Each pack grants single-use codes (direct
                or indirect) once an admin confirms payment.
              </p>
            </div>
            <div className="ml-auto">
              <Button
                size="xs"
                variant="outline"
                onClick={() =>
                  setRefPkgs([
                    ...refPkgs,
                    {
                      id: `ref-${Math.random().toString(36).slice(2, 8)}`,
                      label: "New pack",
                      price: "",
                      count: "",
                    },
                  ])
                }
              >
                <Plus size={12} /> Add pack
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {refPkgs.length === 0 ? (
              <div className="text-xs text-white/50 py-4 text-center">
                No referral code packs configured yet.
              </div>
            ) : (
              refPkgs.map((row, i) => (
                <div
                  key={row.id}
                  className="grid grid-cols-1 gap-2 md:grid-cols-[1.4fr_1fr_1fr_auto] md:items-end rounded-xl border border-white/10 bg-white/[0.03] p-3"
                >
                  <Input
                    label="Label"
                    value={row.label}
                    onChange={(e) =>
                      setRefPkgs(
                        refPkgs.map((r, idx) =>
                          idx === i ? { ...r, label: e.target.value } : r,
                        ),
                      )
                    }
                  />
                  <Input
                    label="Price (₦)"
                    inputMode="numeric"
                    value={row.price}
                    onChange={(e) =>
                      setRefPkgs(
                        refPkgs.map((r, idx) =>
                          idx === i
                            ? { ...r, price: e.target.value.replace(/[^0-9]/g, "") }
                            : r,
                        ),
                      )
                    }
                  />
                  <Input
                    label="Codes in pack"
                    inputMode="numeric"
                    value={row.count}
                    onChange={(e) =>
                      setRefPkgs(
                        refPkgs.map((r, idx) =>
                          idx === i
                            ? { ...r, count: e.target.value.replace(/[^0-9]/g, "") }
                            : r,
                        ),
                      )
                    }
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label="Remove pack"
                    onClick={() => setRefPkgs(refPkgs.filter((_, idx) => idx !== i))}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sherryblossom-gold/10 border border-sherryblossom-gold/30 text-sherryblossom-gold">
              <TrendingUp size={16} />
            </span>
            <div>
              <CardTitle>Referral levels</CardTitle>
              <p className="mt-0.5 text-xs text-white/60">
                Matrix level rewards. A member levels up when every level of
                their downline holds at least 3 referrals with an active paid
                plan (3×3×3…), so advancement follows real purchases. Rewards add
                on top of the direct/indirect bonuses above.
              </p>
            </div>
            <div className="ml-auto flex items-end gap-2">
              <div className="w-28">
                <Input
                  label="Max level"
                  inputMode="numeric"
                  value={maxLevel}
                  onChange={(e) =>
                    setMaxLevel(e.target.value.replace(/[^0-9]/g, ""))
                  }
                />
              </div>
              <Button
                size="xs"
                variant="outline"
                onClick={() =>
                  setLevels([
                    ...levels,
                    { entryBonus: "0", purchasePct: "0", planUpgrade: "" },
                  ])
                }
              >
                <Plus size={12} /> Add level
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {levels.length === 0 ? (
              <div className="text-xs text-white/50 py-4 text-center">
                No levels configured yet.
              </div>
            ) : (
              levels.map((row, i) => (
                <div
                  key={i}
                  className="grid grid-cols-1 gap-2 md:grid-cols-[auto_1fr_1fr_1fr_auto] md:items-end rounded-xl border border-white/10 bg-white/[0.03] p-3"
                >
                  <div className="flex h-10 items-center text-sm font-semibold text-sherryblossom-gold">
                    Level {i + 1}
                  </div>
                  <Input
                    label="Entry bonus (SBC)"
                    inputMode="numeric"
                    value={row.entryBonus}
                    onChange={(e) =>
                      setLevels(
                        levels.map((r, idx) =>
                          idx === i
                            ? {
                                ...r,
                                entryBonus: e.target.value.replace(/[^0-9]/g, ""),
                              }
                            : r,
                        ),
                      )
                    }
                  />
                  <Input
                    label="Purchase %"
                    hint="0.05 = 5%"
                    inputMode="decimal"
                    value={row.purchasePct}
                    onChange={(e) =>
                      setLevels(
                        levels.map((r, idx) =>
                          idx === i
                            ? {
                                ...r,
                                purchasePct: e.target.value.replace(/[^0-9.]/g, ""),
                              }
                            : r,
                        ),
                      )
                    }
                  />
                  <Input
                    label="Plan upgrade"
                    placeholder="e.g. silver"
                    value={row.planUpgrade}
                    onChange={(e) =>
                      setLevels(
                        levels.map((r, idx) =>
                          idx === i ? { ...r, planUpgrade: e.target.value } : r,
                        ),
                      )
                    }
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label="Remove level"
                    onClick={() => setLevels(levels.filter((_, idx) => idx !== i))}
                  >
                    <Trash2 size={14} />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-sherryblossom-gold/10 border border-sherryblossom-gold/30 text-sherryblossom-gold">
              <Shield size={16} />
            </span>
            <div>
              <CardTitle>Change note</CardTitle>
              <p className="mt-0.5 text-xs text-white/60">
                Saved to the admin audit log along with the field-level diff.
              </p>
            </div>
            <div className="ml-auto">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] uppercase",
                  dirty
                    ? "border-sherryblossom-gold/40 bg-sherryblossom-gold/10 text-sherryblossom-gold"
                    : "border-white/10 bg-white/5 text-white/50",
                )}
              >
                <FileText size={10} /> {dirty ? "Unsaved changes" : "In sync"}
              </span>
            </div>
          </CardHeader>
          <CardContent>
            <Textarea
              rows={3}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="Optional note explaining why these settings are being changed (recommended for audit trail)…"
            />
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3 text-[11px] text-white/60">
              <InfoTile
                icon={Crown}
                label="Estimated total fee"
                value={`${((Number(form.withdrawalFeePct ?? 0) + Number(form.withdrawalProcessingFeePct ?? 0)) * 100).toFixed(2)}%`}
                accent="text-sherryblossom-gold"
              />
              <InfoTile
                icon={Banknote}
                label="Allowed per request"
                value={`₦${Number(form.minWithdrawal ?? 0).toLocaleString()} – ₦${Number(form.maxWithdrawal ?? 0).toLocaleString()}`}
                accent="text-white/90"
              />
              <InfoTile
                icon={Shield}
                label="Duplicate prevention"
                value={`${Math.round(Number(form.duplicateWithdrawalWindowMs ?? 0) / 1000)} seconds`}
                accent="text-sherryblossom-pink"
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function validate(
  form: FormState,
  pkgs: PkgRow[],
  refPkgs: RefPkgRow[],
  levels: LevelRow[],
  maxLevel: string,
): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  const num = (s: string) => Number(s);
  if (!isFinite(num(form.referralBonus)) || num(form.referralBonus) < 0)
    errors.push("Referral bonus must be a number >= 0.");
  if (!isFinite(num(form.indirectReferralBonus)) || num(form.indirectReferralBonus) < 0)
    errors.push("Indirect referral bonus must be a number >= 0.");
  if (!isFinite(num(form.coachIndirectBonus)) || num(form.coachIndirectBonus) < 0)
    errors.push("Coach indirect override must be a number >= 0.");
  const fee = num(form.withdrawalFeePct);
  const pfee = num(form.withdrawalProcessingFeePct);
  if (!isFinite(fee) || fee < 0 || fee >= 1) errors.push("Platform fee must be between 0 and 1 (e.g. 0.05 for 5%).");
  if (!isFinite(pfee) || pfee < 0 || pfee >= 1) errors.push("Processing fee must be between 0 and 1.");
  if (fee + pfee >= 1) errors.push("Combined platform + processing fees must be under 100%.");
  const minW = num(form.minWithdrawal);
  const maxW = num(form.maxWithdrawal);
  if (!isFinite(minW) || minW <= 0) errors.push("Minimum withdrawal must be greater than 0.");
  if (!isFinite(maxW) || maxW <= minW) errors.push("Maximum withdrawal must be greater than minimum.");
  const dup = num(form.duplicateWithdrawalWindowMs);
  if (!isFinite(dup) || dup < 0 || dup > 24 * 3600 * 1000) errors.push("Duplicate window must be a reasonable ms value (0–86,400,000).");
  const mb = num(form.maxBankAccounts);
  if (!isFinite(mb) || mb < 1 || mb > 20) errors.push("Max bank accounts must be between 1 and 20.");
  const dName = form.depositBankName.trim();
  const dNum = form.depositBankAccountNumber.trim();
  const dAcct = form.depositBankAccountName.trim();
  const anyBank = dName || dNum || dAcct;
  if (anyBank && (!dName || !dNum || !dAcct))
    errors.push("Deposit bank details must include bank name, account number and account name (or leave all blank).");
  if (dNum && (!/^\d+$/.test(dNum) || dNum.length < 8))
    errors.push("Deposit account number must be at least 8 digits.");
  if (pkgs.length === 0) errors.push("Add at least one coin package.");
  const seenIds = new Set<string>();
  pkgs.forEach((r, i) => {
    const label = r.label.trim();
    const price = Number(r.price);
    const coins = Number(r.coins);
    if (!label) errors.push(`Package ${i + 1}: label is required.`);
    if (!isFinite(price) || price <= 0 || !Number.isInteger(price))
      errors.push(`Package ${i + 1}: price must be a positive whole number.`);
    if (!isFinite(coins) || coins <= 0 || !Number.isInteger(coins))
      errors.push(`Package ${i + 1}: coins must be a positive whole number.`);
    if (seenIds.has(r.id)) errors.push(`Package ${i + 1}: duplicate id.`);
    seenIds.add(r.id);
  });
  if (refPkgs.length === 0) errors.push("Add at least one referral code pack.");
  const seenRefIds = new Set<string>();
  refPkgs.forEach((r, i) => {
    const label = r.label.trim();
    const price = Number(r.price);
    const count = Number(r.count);
    if (!label) errors.push(`Code pack ${i + 1}: label is required.`);
    if (!isFinite(price) || price <= 0 || !Number.isInteger(price))
      errors.push(`Code pack ${i + 1}: price must be a positive whole number.`);
    if (!isFinite(count) || count <= 0 || !Number.isInteger(count))
      errors.push(`Code pack ${i + 1}: code count must be a positive whole number.`);
    if (seenRefIds.has(r.id)) errors.push(`Code pack ${i + 1}: duplicate id.`);
    seenRefIds.add(r.id);
  });
  const maxLvl = Number(maxLevel);
  if (!isFinite(maxLvl) || maxLvl < 1 || maxLvl > 20 || !Number.isInteger(maxLvl))
    errors.push("Max referral level must be a whole number between 1 and 20.");
  if (levels.length === 0) errors.push("Add at least one referral level.");
  if (isFinite(maxLvl) && levels.length > maxLvl)
    errors.push("Number of referral levels cannot exceed the max level cap.");
  levels.forEach((r, i) => {
    const bonus = Number(r.entryBonus);
    const pct = Number(r.purchasePct);
    if (!isFinite(bonus) || bonus < 0)
      errors.push(`Level ${i + 1}: entry bonus must be a number >= 0.`);
    if (!isFinite(pct) || pct < 0 || pct > 1)
      errors.push(`Level ${i + 1}: purchase % must be between 0 and 1 (e.g. 0.05 = 5%).`);
  });
  return { ok: errors.length === 0, errors };
}

function NumField({
  label,
  sub,
  value,
  onChange,
  decimals,
}: {
  label: string;
  sub?: string;
  value: string;
  onChange: (v: string) => void;
  decimals?: boolean;
}) {
  return (
    <Input
      label={label}
      hint={sub}
      inputMode={decimals ? "decimal" : "numeric"}
      value={value}
      onChange={(e) => onChange(decimals ? e.target.value.replace(/[^0-9.]/g, "") : e.target.value.replace(/[^0-9]/g, ""))}
    />
  );
}

function TextField({
  label,
  sub,
  value,
  onChange,
}: {
  label: string;
  sub?: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <Input label={label} hint={sub} value={value} onChange={(e) => onChange(e.target.value)} />
  );
}

function InfoTile({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: React.ComponentType<any>;
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <div className="glass !p-3 flex items-center gap-2">
      <span className={cn("inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 border border-white/10", accent)}>
        <Icon size={14} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="text-[10px] uppercase tracking-wide text-white/50">{label}</div>
        <div className={cn("text-sm font-semibold truncate", accent)}>{value}</div>
      </div>
    </div>
  );
}
