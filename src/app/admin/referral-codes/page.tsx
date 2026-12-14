"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import {
  Search,
  Copy,
  Check,
  KeyRound,
  Users,
  GraduationCap,
  Sparkles,
  Inbox,
  CheckCircle2,
  XCircle,
  Send,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { cn, formatDateTime } from "@/lib/utils";
import {
  adminListUsersAction,
  adminListCoachesAction,
  adminGenerateUserReferralCodeAction,
  adminGenerateCoachReferralCodeAction,
  adminListReferralRequestsAction,
  adminConfirmReferralPaymentAction,
  adminSendReferralCodesAction,
  adminRejectReferralRequestAction,
} from "@/server/actions/adminActions";
import type { UserDoc, CoachDoc, ReferralRequestDoc } from "@/types";

type Tab = "users" | "coaches" | "requests";

type Selected = {
  kind: Tab;
  uid: string;
  name: string;
  email: string;
  referralCode?: string;
};

function CodeChip({
  code,
  copied,
  onCopy,
}: {
  code?: string;
  copied: boolean;
  onCopy: (code: string, e: React.MouseEvent) => void;
}) {
  if (!code) {
    return <span className="text-xs text-white/40">Not assigned</span>;
  }
  return (
    <span
      role="button"
      tabIndex={0}
      title="Copy code"
      onClick={(e) => onCopy(code, e)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onCopy(code, e as unknown as React.MouseEvent);
      }}
      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-xs text-white/80 transition hover:bg-white/10"
    >
      {code}
      {copied ? (
        <Check size={12} className="text-emerald-400" />
      ) : (
        <Copy size={12} className="text-white/50" />
      )}
    </span>
  );
}

export default function AdminReferralCodesClient() {
  const { toast } = useToast();
  const [tab, setTab] = useState<Tab>("users");
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<UserDoc[]>([]);
  const [coaches, setCoaches] = useState<CoachDoc[]>([]);
  const [requests, setRequests] = useState<ReferralRequestDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [lastGenerated, setLastGenerated] = useState<{
    code: string;
    name: string;
  } | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [, startTx] = useTransition();

  const load = useCallback(() => {
    setLoading(true);
    startTx(async () => {
      try {
        if (tab === "requests") {
          const res = (await adminListReferralRequestsAction()) as {
            ok?: boolean;
            requests?: ReferralRequestDoc[];
          };
          setRequests(res?.requests ?? []);
        } else if (tab === "users") {
          const res = (await adminListUsersAction({
            search: query.trim() || undefined,
            sortBy: "createdAt",
            sortDir: "desc",
            limit: 50,
            offset: 0,
          } as any)) as { users?: UserDoc[] };
          setUsers(res?.users ?? []);
        } else {
          const res = (await adminListCoachesAction({
            search: query.trim() || undefined,
            status: "all",
          })) as { ok?: boolean; coaches?: CoachDoc[] };
          setCoaches(res?.coaches ?? []);
        }
      } catch {
        if (tab === "requests") setRequests([]);
        else if (tab === "users") setUsers([]);
        else setCoaches([]);
      } finally {
        setLoading(false);
      }
    });
  }, [tab, query]);

  useEffect(load, [load]);

  function handleError(e: unknown) {
    const msg = e instanceof Error ? e.message : "";
    toast({
      variant: "error",
      title: "Failed to generate code",
      description:
        msg === "Forbidden"
          ? "Your admin session has expired. Please sign in again."
          : msg || "Please try again.",
    });
  }

  async function handleCopy(code: string, e?: React.MouseEvent) {
    e?.stopPropagation();
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      setTimeout(() => setCopied((c) => (c === code ? null : c)), 1500);
    } catch {
      // clipboard unavailable
    }
  }

  function selectAccount(item: {
    uid: string;
    name: string;
    email: string;
    referralCode?: string;
  }) {
    setSelected({
      kind: tab,
      uid: item.uid,
      name: item.name,
      email: item.email,
      referralCode: item.referralCode,
    });
  }

  async function handleConfirmPayment(requestId: string) {
    setBusyId(requestId);
    try {
      const r = (await adminConfirmReferralPaymentAction({ requestId })) as {
        ok?: boolean;
        error?: string;
      };
      if (r?.ok) {
        setRequests((prev) =>
          prev.map((x) =>
            x.id === requestId
              ? { ...x, status: "paid", paymentConfirmedAt: Date.now() }
              : x,
          ),
        );
        toast({
          variant: "success",
          title: "Payment confirmed",
          description: "You can now send the codes to the coach.",
        });
      } else {
        toast({
          variant: "error",
          title: "Failed to confirm payment",
          description: r?.error ?? "Please try again.",
        });
      }
    } catch (e) {
      handleError(e);
    } finally {
      setBusyId(null);
    }
  }

  async function handleSendCodes(requestId: string) {
    setBusyId(requestId);
    try {
      const r = (await adminSendReferralCodesAction({ requestId })) as {
        ok?: boolean;
        codes?: string[];
        error?: string;
      };
      if (r?.ok) {
        const codes = r.codes ?? [];
        setRequests((prev) =>
          prev.map((x) =>
            x.id === requestId
              ? { ...x, status: "sent", sentAt: Date.now(), codes }
              : x,
          ),
        );
        toast({
          variant: "success",
          title: "Codes sent",
          description: `${codes.length} code${codes.length === 1 ? "" : "s"} delivered to the coach.`,
        });
      } else {
        toast({
          variant: "error",
          title: "Failed to send codes",
          description: r?.error ?? "Please try again.",
        });
      }
    } catch (e) {
      handleError(e);
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(requestId: string) {
    setBusyId(requestId);
    try {
      const r = (await adminRejectReferralRequestAction({ requestId })) as {
        ok?: boolean;
        error?: string;
      };
      if (r?.ok) {
        setRequests((prev) =>
          prev.map((x) => (x.id === requestId ? { ...x, status: "rejected" } : x)),
        );
        toast({ variant: "success", title: "Request rejected" });
      } else {
        toast({
          variant: "error",
          title: "Failed to reject request",
          description: r?.error ?? "Please try again.",
        });
      }
    } catch (e) {
      handleError(e);
    } finally {
      setBusyId(null);
    }
  }

  async function handleGenerate() {
    if (!selected) return;
    setGenerating(true);
    try {
      const res =
        selected.kind === "users"
          ? await adminGenerateUserReferralCodeAction({ uid: selected.uid })
          : await adminGenerateCoachReferralCodeAction({ uid: selected.uid });
      const r = res as { ok?: boolean; referralCode?: string; error?: string };
      if (r?.ok && r.referralCode) {
        const code = r.referralCode;
        if (selected.kind === "users") {
          setUsers((prev) =>
            prev.map((u) =>
              u.uid === selected.uid ? { ...u, referralCode: code } : u,
            ),
          );
        } else {
          setCoaches((prev) =>
            prev.map((c) =>
              c.uid === selected.uid ? { ...c, referralCode: code } : c,
            ),
          );
        }
        setSelected((prev) => (prev ? { ...prev, referralCode: code } : prev));
        setLastGenerated({ code, name: selected.name });
        toast({
          variant: "success",
          title: "Referral code generated",
          description: `${selected.name}: ${code}`,
        });
      } else {
        toast({
          variant: "error",
          title: "Failed to generate code",
          description: r?.error ?? "Please try again.",
        });
      }
    } catch (e) {
      handleError(e);
    } finally {
      setGenerating(false);
    }
  }

  const list = tab === "users" ? users : coaches;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound size={18} /> Referral codes
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="mb-5 text-sm text-white/60">
          {tab === "requests"
            ? "Coaches request code packs here. Confirm the coach's payment first, then send the codes to the coach."
            : "Select an account below, then click Generate referral code. Codes are only issued here — they are never created automatically."}
        </p>

        {/* Tab switch */}
        <div className="mb-4 inline-flex rounded-xl border border-white/10 bg-white/5 p-1">
          {(["users", "coaches", "requests"] as Tab[]).map((t) => {
            const pendingCount = requests.filter(
              (r) => r.status === "pending",
            ).length;
            return (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTab(t);
                  setQuery("");
                  setSelected(null);
                  setLastGenerated(null);
                }}
                className={cn(
                  "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition",
                  tab === t
                    ? "bg-white/15 text-white"
                    : "text-white/60 hover:text-white",
                )}
              >
                {t === "users" ? (
                  <Users size={14} />
                ) : t === "coaches" ? (
                  <GraduationCap size={14} />
                ) : (
                  <Inbox size={14} />
                )}
                {t === "users" ? "Users" : t === "coaches" ? "Coaches" : "Requests"}
                {t === "requests" && pendingCount > 0 ? (
                  <span className="ml-1 rounded-full bg-sherryblossom-gold/20 px-1.5 text-xs text-sherryblossom-gold">
                    {pendingCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {tab === "requests" ? (
          <>
            {loading ? (
              <p className="py-8 text-center text-sm text-white/50">Loading…</p>
            ) : requests.length === 0 ? (
              <p className="py-8 text-center text-sm text-white/50">
                No referral code requests yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {requests.map((r) => {
                  const busy = busyId === r.id;
                  const statusStyles: Record<string, string> = {
                    pending: "border-amber-400/30 bg-amber-500/10 text-amber-300",
                    paid: "border-sky-400/30 bg-sky-500/10 text-sky-300",
                    sent: "border-emerald-400/30 bg-emerald-500/10 text-emerald-300",
                    rejected: "border-red-400/30 bg-red-500/10 text-red-300",
                  };
                  const statusLabels: Record<string, string> = {
                    pending: "Awaiting payment",
                    paid: "Payment confirmed",
                    sent: "Codes sent",
                    rejected: "Rejected",
                  };
                  return (
                    <li
                      key={r.id}
                      className="rounded-xl border border-white/10 bg-white/5 p-3.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-white">
                            {r.coachName}
                          </p>
                          <p className="truncate text-xs text-white/50">
                            {r.coachEmail}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
                            statusStyles[r.status],
                          )}
                        >
                          {r.status === "pending" ? (
                            <Clock size={12} />
                          ) : r.status === "paid" ? (
                            <CheckCircle2 size={12} />
                          ) : r.status === "sent" ? (
                            <Send size={12} />
                          ) : (
                            <XCircle size={12} />
                          )}
                          {statusLabels[r.status]}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/60">
                        <span>
                          <span className="text-white/40">Pack:</span>{" "}
                          <span className="text-white/80">{r.packageLabel}</span>
                        </span>
                        <span>
                          <span className="text-white/40">Count:</span>{" "}
                          <span className="text-white/80">{r.codeCount}</span>
                        </span>
                        <span>
                          <span className="text-white/40">Type:</span>{" "}
                          <span className="text-white/80">
                            {r.type === "direct" ? "Direct" : "Indirect"}
                          </span>
                        </span>
                        <span>
                          <span className="text-white/40">Amount:</span>{" "}
                          <span className="text-white/80">
                            ₦{r.priceNgn.toLocaleString()}
                          </span>
                        </span>
                        <span>
                          <span className="text-white/40">Requested:</span>{" "}
                          <span className="text-white/80">
                            {formatDateTime(r.createdAt)}
                          </span>
                        </span>
                      </div>

                      {r.note ? (
                        <p className="mt-2 rounded-lg bg-white/5 px-2.5 py-1.5 text-xs text-white/60">
                          {r.note}
                        </p>
                      ) : null}

                      {r.rejectReason ? (
                        <p className="mt-2 rounded-lg bg-red-500/10 px-2.5 py-1.5 text-xs text-red-300">
                          Rejected: {r.rejectReason}
                        </p>
                      ) : null}

                      {r.status === "sent" && r.codes && r.codes.length > 0 ? (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {r.codes.map((code) => (
                            <button
                              key={code}
                              type="button"
                              onClick={() => handleCopy(code)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-xs text-white/80 transition hover:bg-white/10"
                            >
                              {code}
                              {copied === code ? (
                                <Check size={12} className="text-emerald-400" />
                              ) : (
                                <Copy size={12} className="text-white/50" />
                              )}
                            </button>
                          ))}
                        </div>
                      ) : null}

                      {r.status === "pending" || r.status === "paid" ? (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {r.status === "pending" ? (
                            <Button
                              size="sm"
                              onClick={() => handleConfirmPayment(r.id)}
                              disabled={busy}
                              loading={busy}
                            >
                              <CheckCircle2 size={14} /> Confirm payment
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => handleSendCodes(r.id)}
                              disabled={busy}
                              loading={busy}
                            >
                              <Send size={14} /> Send code to coach
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleReject(r.id)}
                            disabled={busy}
                          >
                            <XCircle size={14} /> Reject
                          </Button>
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        ) : (
          <>
        {/* Generate form */}
        <div className="mb-5 rounded-xl border border-white/10 bg-white/5 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white">
                Generate a referral code
              </p>
              {selected ? (
                <p className="mt-0.5 truncate text-xs text-white/60">
                  {selected.name} · {selected.email}
                  {selected.referralCode ? (
                    <>
                      {" "}
                      · current code{" "}
                      <span className="font-mono text-white/80">
                        {selected.referralCode}
                      </span>
                    </>
                  ) : (
                    " · no code yet"
                  )}
                </p>
              ) : (
                <p className="mt-0.5 text-xs text-white/50">
                  Select a {tab === "users" ? "user" : "coach"} from the list
                  below.
                </p>
              )}
            </div>
            <Button
              onClick={handleGenerate}
              disabled={!selected}
              loading={generating}
            >
              <Sparkles size={16} /> Generate referral code
            </Button>
          </div>

          {lastGenerated ? (
            <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-2">
              <div className="min-w-0 text-sm text-white/85">
                <span className="text-white/60">{lastGenerated.name}:</span>{" "}
                <span className="font-mono font-semibold text-white">
                  {lastGenerated.code}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(lastGenerated.code)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1 text-xs text-white/80 transition hover:bg-white/10"
              >
                {copied === lastGenerated.code ? (
                  <>
                    <Check size={12} className="text-emerald-400" /> Copied
                  </>
                ) : (
                  <>
                    <Copy size={12} /> Copy
                  </>
                )}
              </button>
            </div>
          ) : null}
        </div>

        {/* Search */}
        <div className="relative mb-3">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/40"
          />
          <Input
            placeholder={`Search ${tab === "users" ? "name, email, uid…" : "name, email…"}`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-9 py-0 pl-9"
          />
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-white/50">Loading…</p>
        ) : list.length === 0 ? (
          <p className="py-8 text-center text-sm text-white/50">
            No {tab} found.
          </p>
        ) : (
          <ul className="space-y-1">
            {tab === "users"
              ? users.map((u) => {
                  const isSelected =
                    selected?.kind === "users" && selected.uid === u.uid;
                  return (
                    <li key={u.uid}>
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => selectAccount(u)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") selectAccount(u);
                        }}
                        className={cn(
                          "flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition",
                          isSelected
                            ? "bg-white/10 ring-1 ring-sherryblossom-gold/40"
                            : "hover:bg-white/5",
                        )}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-white">
                            {u.name}
                          </p>
                          <p className="truncate text-xs text-white/50">
                            {u.email}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <CodeChip
                            code={u.referralCode}
                            copied={!!u.referralCode && copied === u.referralCode}
                            onCopy={handleCopy}
                          />
                          {isSelected ? (
                            <Check size={16} className="text-sherryblossom-gold" />
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })
              : coaches.map((c) => {
                  const isSelected =
                    selected?.kind === "coaches" && selected.uid === c.uid;
                  return (
                    <li key={c.uid}>
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => selectAccount(c)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") selectAccount(c);
                        }}
                        className={cn(
                          "flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition",
                          isSelected
                            ? "bg-white/10 ring-1 ring-sherryblossom-gold/40"
                            : "hover:bg-white/5",
                        )}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-white">
                            {c.name}
                          </p>
                          <p className="truncate text-xs text-white/50">
                            {c.email}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <CodeChip
                            code={c.referralCode}
                            copied={!!c.referralCode && copied === c.referralCode}
                            onCopy={handleCopy}
                          />
                          {isSelected ? (
                            <Check size={16} className="text-sherryblossom-gold" />
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
          </ul>
        )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
