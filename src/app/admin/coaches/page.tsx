"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Search,
  UserPlus,
  Ban,
  UserCheck,
  Copy,
  Check,
  GraduationCap,
  Wallet,
  Trash2,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { Modal } from "@/components/ui/Modal";
import { FormAlert } from "@/components/ui/Form";
import { useToast } from "@/components/ui/Toast";
import {
  adminListCoachesAction,
  adminCreateCoachAction,
  adminSetCoachStatusAction,
  adminUpdateCoachBalanceAction,
  adminDeleteCoachAction,
  adminGenerateCoachReferralCodeAction,
} from "@/server/actions/adminActions";
import { adminCreateCoachSchema, REGISTER_COUNTRIES } from "@/lib/validations/schemas";
import { buildReferralLink } from "@/lib/constants";
import { formatDateTime, formatAPN, cn } from "@/lib/utils";
import type { CoachDoc, CoachEmailResult } from "@/types";

type FormState = {
  name: string;
  username: string;
  email: string;
  phone: string;
  country: string;
  password: string;
};

const EMPTY_FORM: FormState = {
  name: "",
  username: "",
  email: "",
  phone: "",
  country: "",
  password: "",
};

const COUNTRY_OPTIONS = REGISTER_COUNTRIES.map((c) => ({
  value: c.name,
  label: `${c.name} (${c.dialCode})`,
}));

const COUNTRY_DIAL_CODES: Record<string, string> = Object.fromEntries(
  REGISTER_COUNTRIES.map((c) => [c.name, c.dialCode]),
);

export default function AdminCoachesClient() {
  const { toast } = useToast();
  const [coaches, setCoaches] = useState<CoachDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const [openCreate, setOpenCreate] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [openFund, setOpenFund] = useState<{ coach: CoachDoc } | null>(null);
  const [fundDelta, setFundDelta] = useState("");
  const [fundReason, setFundReason] = useState("");
  const [fundError, setFundError] = useState<string | null>(null);
  const [openDelete, setOpenDelete] = useState<{ coach: CoachDoc } | null>(null);
  const [deleteReason, setDeleteReason] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = (await adminListCoachesAction({
        search: query.trim() || undefined,
        status: statusFilter as "all" | "active" | "suspended",
      })) as { ok?: boolean; coaches?: CoachDoc[] };
      setCoaches(res?.coaches ?? []);
    } catch {
      setCoaches([]);
    } finally {
      setLoading(false);
    }
  }, [query, statusFilter]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  function coachLink(name?: string) {
    return buildReferralLink(name);
  }

  async function handleCopy(code: string, name?: string) {
    try {
      await navigator.clipboard.writeText(coachLink(name));
      setCopied(code);
      setTimeout(() => setCopied((c) => (c === code ? null : c)), 1500);
    } catch {
      // clipboard unavailable
    }
  }

  async function handleToggleStatus(coach: CoachDoc) {
    const to = coach.status === "active" ? "suspended" : "active";
    setBusy(`status-${coach.uid}`);
    try {
      const res = (await adminSetCoachStatusAction({
        uid: coach.uid,
        status: to,
      })) as { ok: boolean; error?: string };
      if (res.ok) {
        setCoaches((prev) =>
          prev.map((c) => (c.uid === coach.uid ? { ...c, status: to } : c)),
        );
      }
    } catch {
      // Ignore; the row keeps its previous status.
    } finally {
      setBusy(null);
    }
  }

  async function handleGenerateCode(coach: CoachDoc) {
    setBusy(`code-${coach.uid}`);
    try {
      const res = (await adminGenerateCoachReferralCodeAction({
        uid: coach.uid,
      })) as { ok?: boolean; referralCode?: string; error?: string };
      if (res?.ok && res.referralCode) {
        setCoaches((prev) =>
          prev.map((c) =>
            c.uid === coach.uid ? { ...c, referralCode: res.referralCode! } : c,
          ),
        );
        toast({
          variant: "success",
          title: "New referral code",
          description: `${coach.name}: ${res.referralCode}`,
        });
      } else {
        toast({
          variant: "error",
          title: "Failed to generate code",
          description: res?.error ?? "Please try again.",
        });
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      toast({
        variant: "error",
        title: "Failed to generate code",
        description:
          msg === "Forbidden"
            ? "Your admin session has expired. Please sign in again."
            : msg || "Please try again.",
      });
    } finally {
      setBusy(null);
    }
  }

  async function handleCreate() {
    setFormError(null);
    const parsed = adminCreateCoachSchema.safeParse(form);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed.error.flatten().fieldErrors)) {
        if (Array.isArray(v) && v[0]) errs[k] = v[0] as string;
      }
      setFormErrors(errs);
      return;
    }
    setFormErrors({});
    setSaving(true);
    try {
      const res = (await adminCreateCoachAction(parsed.data)) as {
        ok?: boolean;
        coach?: CoachDoc;
        email?: CoachEmailResult;
        error?: unknown;
      };
      if (res?.ok) {
        setOpenCreate(false);
        setForm(EMPTY_FORM);
        void refresh();
        const email = res.email;
        const coachEmail = res.coach?.email ?? parsed.data.email;
        if (email?.sent) {
          toast({
            variant: "success",
            title: "Coach created",
            description: `Sign-in details were emailed to ${coachEmail}.`,
          });
        } else if (email?.skipped) {
          toast({
            variant: "warning",
            title: "Coach created — email not sent",
            description:
              "Email is not configured. Share the credentials with the coach manually.",
            duration: 10000,
          });
        } else {
          toast({
            variant: "error",
            title: "Coach created — email failed",
            description:
              email?.error ??
              `Could not email ${coachEmail}. Share the credentials manually.`,
            duration: 10000,
          });
        }
        return;
      }
      const err = res?.error;
      if (err && typeof err === "object") {
        const errs: Record<string, string> = {};
        for (const [k, v] of Object.entries(err as Record<string, unknown>)) {
          if (Array.isArray(v) && v[0]) errs[k === "_" ? "form" : k] = String(v[0]);
        }
        if (errs.form) {
          setFormError(errs.form);
          delete errs.form;
        }
        setFormErrors(errs);
      } else if (typeof err === "string") {
        setFormError(err);
      } else {
        setFormError("Failed to create coach");
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      setFormError(
        msg === "Forbidden"
          ? "Your admin session has expired. Please sign in again."
          : msg || "Failed to create coach. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleFund() {
    if (!openFund) return;
    setFundError(null);
    const delta = Number(fundDelta);
    if (!Number.isFinite(delta) || delta === 0) {
      setFundError("Enter a non-zero amount.");
      return;
    }
    if (fundReason.trim().length < 2) {
      setFundError("Reason must be at least 2 characters.");
      return;
    }
    setBusy(`fund-${openFund.coach.uid}`);
    try {
      const res = (await adminUpdateCoachBalanceAction({
        uid: openFund.coach.uid,
        delta,
        reason: fundReason.trim(),
      })) as { ok: boolean; error?: string };
      if (res.ok) {
        setOpenFund(null);
        setFundDelta("");
        setFundReason("");
        void refresh();
        return;
      }
      setFundError(res.error ?? "Failed to update coach balance");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      setFundError(
        msg === "Forbidden"
          ? "Your admin session has expired. Please sign in again."
          : msg || "Failed to update coach balance.",
      );
    } finally {
      setBusy(null);
    }
  }

  async function handleDelete() {
    if (!openDelete) return;
    setDeleteError(null);
    setBusy(`delete-${openDelete.coach.uid}`);
    try {
      const res = (await adminDeleteCoachAction({
        uid: openDelete.coach.uid,
        reason: deleteReason.trim() || undefined,
      })) as { ok: boolean; error?: string };
      if (res.ok) {
        setOpenDelete(null);
        setDeleteReason("");
        void refresh();
        return;
      }
      setDeleteError(res.error ?? "Failed to delete coach");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      setDeleteError(
        msg === "Forbidden"
          ? "Your admin session has expired. Please sign in again."
          : msg || "Failed to delete coach.",
      );
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Coaches</h1>
          <p className="mt-1 text-sm text-white/60">
            Register coaches who can refer new users to the platform.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="relative">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40"
            />
            <Input
              placeholder="Search name, email, code…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9 h-9 py-0 min-w-[220px]"
            />
          </div>
          <Button size="sm" onClick={() => setOpenCreate(true)}>
            <UserPlus size={14} /> Add coach
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <GraduationCap size={16} className="text-sherryblossom-gold" />
            <CardTitle className="text-base">
              {coaches.length} coach{coaches.length === 1 ? "" : "es"}
            </CardTitle>
          </div>
          <Select
            className="h-8 py-0 text-xs min-w-[140px]"
            value={statusFilter}
            options={[
              { value: "all", label: "All statuses" },
              { value: "active", label: "Active" },
              { value: "suspended", label: "Suspended" },
            ]}
            onChange={(v) => setStatusFilter(v)}
          />
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="py-6 text-center text-sm text-white/50">Loading…</p>
          ) : coaches.length === 0 ? (
            <p className="py-6 text-center text-sm text-white/50">
              No coaches yet. Use “Add coach” to register one.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px] text-left text-sm">
                <thead>
                  <tr className="text-xs uppercase tracking-wide text-white/50">
                    <th className="px-3 py-2">Coach</th>
                    <th className="px-3 py-2">Phone</th>
                    <th className="px-3 py-2">Referral code</th>
                    <th className="px-3 py-2">Referrals</th>
                    <th className="px-3 py-2 text-right">Balance</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Joined</th>
                    <th className="px-3 py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {coaches.map((c) => (
                    <tr
                      key={c.uid}
                      className="border-t border-white/10 align-middle"
                    >
                      <td className="px-3 py-3">
                        <div className="font-medium text-white">{c.name}</div>
                        <div className="text-xs text-white/50">{c.email}</div>
                      </td>
                      <td className="px-3 py-3 text-white/80">{c.phone}</td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2">
                          <code className="rounded-md bg-white/10 px-2 py-0.5 text-xs text-sherryblossom-gold">
                            {c.referralCode}
                          </code>
                          <button
                            type="button"
                            onClick={() => handleCopy(c.referralCode, c.name)}
                            className="text-white/50 hover:text-white"
                            aria-label="Copy referral link"
                          >
                            {copied === c.referralCode ? (
                              <Check size={14} className="text-emerald-400" />
                            ) : (
                              <Copy size={14} />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-3 py-3 text-white/80">
                        {c.referralsCount ?? 0}
                      </td>
                      <td className="px-3 py-3 text-right text-xs font-medium text-white">
                        {formatAPN(c.balance ?? 0)}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={cn(
                            "inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                            c.status === "active"
                              ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                              : "border-red-500/30 bg-red-500/15 text-red-300",
                          )}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-xs text-white/60">
                        {formatDateTime(c.createdAt)}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            loading={busy === `status-${c.uid}`}
                            onClick={() => handleToggleStatus(c)}
                          >
                            {c.status === "active" ? (
                              <>
                                <Ban size={14} /> Suspend
                              </>
                            ) : (
                              <>
                                <UserCheck size={14} /> Activate
                              </>
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            loading={busy === `code-${c.uid}`}
                            onClick={() => handleGenerateCode(c)}
                          >
                            <RefreshCw size={14} /> New code
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setOpenFund({ coach: c });
                              setFundDelta("");
                              setFundReason("");
                              setFundError(null);
                            }}
                          >
                            <Wallet size={14} /> Fund
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            loading={busy === `delete-${c.uid}`}
                            onClick={() => {
                              setOpenDelete({ coach: c });
                              setDeleteReason("");
                              setDeleteError(null);
                            }}
                          >
                            <Trash2 size={14} /> Delete
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Modal
        open={openCreate}
        onOpenChange={(o) => {
          if (o || saving) return;
          setOpenCreate(false);
          setForm(EMPTY_FORM);
          setFormErrors({});
          setFormError(null);
        }}
        title="Add coach"
        description="Create a coach account. Only administrators can register coaches."
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => setOpenCreate(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button onClick={handleCreate} loading={saving}>
              Create coach
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {formError ? (
            <FormAlert variant="error">{formError}</FormAlert>
          ) : null}
          <Input
            label="Full name *"
            placeholder="Coach name"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            error={formErrors.name}
          />
          <Input
            label="Username *"
            placeholder="e.g. coach_ada"
            autoComplete="off"
            value={form.username}
            onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
            error={formErrors.username}
            hint="The coach's login handle. Letters, numbers and underscores only."
          />
          <Input
            label="Email *"
            type="email"
            placeholder="coach@example.com"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            error={formErrors.email}
          />
          <Select
            label="Country *"
            placeholder="Select a country"
            options={COUNTRY_OPTIONS}
            value={form.country}
            error={formErrors.country}
            onChange={(country) => {
              setForm((f) => {
                const dialCode = COUNTRY_DIAL_CODES[country];
                return {
                  ...f,
                  country,
                  phone: dialCode ? `${dialCode} ` : f.phone,
                };
              });
            }}
          />
          <Input
            label="Phone *"
            placeholder="+234 801 234 5678"
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            error={formErrors.phone}
          />
          <Input
            label="Temporary password *"
            type="password"
            placeholder="••••••••"
            value={form.password}
            onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            error={formErrors.password}
            hint="At least 8 characters with one uppercase letter and one number. The coach can sign in immediately with these credentials."
          />
        </div>
      </Modal>

      <Modal
        open={!!openFund}
        onOpenChange={(o) => !o && setOpenFund(null)}
        title={`Fund coach: ${openFund?.coach.name ?? ""}`}
        description="Adjust this coach's dashboard balance. Positive values credit, negative values debit."
        footer={
          <>
            <Button variant="outline" onClick={() => setOpenFund(null)}>
              Cancel
            </Button>
            <Button
              loading={busy === `fund-${openFund?.coach.uid}`}
              onClick={handleFund}
            >
              Apply
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {fundError ? <FormAlert variant="error">{fundError}</FormAlert> : null}
          <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-white/70">
            Current balance:{" "}
            <span className="font-medium text-white">
              {formatAPN(openFund?.coach.balance ?? 0)}
            </span>
          </div>
          <Input
            label="Amount (SBC)"
            type="number"
            placeholder="e.g. 1000 or -500"
            value={fundDelta}
            onChange={(e) => setFundDelta(e.target.value)}
          />
          <Textarea
            label="Reason (minimum 2 characters)"
            rows={3}
            placeholder="Why is this balance being adjusted?"
            value={fundReason}
            onChange={(e) => setFundReason(e.target.value)}
          />
        </div>
      </Modal>

      <Modal
        open={!!openDelete}
        onOpenChange={(o) => !o && setOpenDelete(null)}
        title={`Delete coach: ${openDelete?.coach.name ?? ""}`}
        description="This permanently removes the coach account and their sign-in access. This cannot be undone."
        footer={
          <>
            <Button variant="outline" onClick={() => setOpenDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={busy === `delete-${openDelete?.coach.uid}`}
              onClick={handleDelete}
            >
              <Trash2 size={14} /> Delete coach
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          {deleteError ? (
            <FormAlert variant="error">{deleteError}</FormAlert>
          ) : null}
          <Textarea
            label="Reason (optional)"
            rows={3}
            placeholder="Why is this coach being deleted?"
            value={deleteReason}
            onChange={(e) => setDeleteReason(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  );
}
