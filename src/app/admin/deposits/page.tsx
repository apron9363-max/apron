"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  AlertTriangle,
  UserCheck,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Modal } from "@/components/ui/Modal";
import {
  adminListDepositsAction,
  adminApproveDepositAction,
  adminRejectDepositAction,
} from "@/server/actions/adminActions";
import { formatDateTime, cn } from "@/lib/utils";
import type { DepositDoc } from "@/types";

type EnrichedDeposit = DepositDoc & { userName?: string; userEmail?: string };

const STATUSES: Array<{ key: "all" | DepositDoc["status"]; label: string }> = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "approved", label: "Approved" },
  { key: "rejected", label: "Rejected" },
];

export default function AdminDepositsClient() {
  const [deposits, setDeposits] = useState<EnrichedDeposit[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<(typeof STATUSES)[number]["key"]>("all");
  const [, startTx] = useTransition();

  const [approveOpen, setApproveOpen] = useState<EnrichedDeposit | null>(null);
  const [rejectOpen, setRejectOpen] = useState<EnrichedDeposit | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(() => {
    setLoading(true);
    startTx(async () => {
      const res = (await adminListDepositsAction({
        status: statusFilter,
        search: query.trim() || undefined,
        limit: 300,
      })) as any;
      if (res.ok) {
        setDeposits((res.deposits ?? []) as EnrichedDeposit[]);
      }
      setLoading(false);
    });
  }, [statusFilter, query]);

  useEffect(refresh, [refresh]);

  async function handleApprove() {
    if (!approveOpen) return;
    setError(null);
    setBusy(`approve-${approveOpen.id}`);
    const res = (await adminApproveDepositAction({ depositId: approveOpen.id })) as any;
    setBusy(null);
    if (res.ok) {
      setApproveOpen(null);
      refresh();
    } else {
      setError(res.error ?? "Unable to approve deposit.");
    }
  }

  async function handleReject() {
    if (!rejectOpen) return;
    const reason = rejectReason.trim();
    if (reason.length < 3) return;
    setError(null);
    setBusy(`reject-${rejectOpen.id}`);
    const res = (await adminRejectDepositAction({
      depositId: rejectOpen.id,
      reason,
    })) as any;
    setBusy(null);
    if (res.ok) {
      setRejectOpen(null);
      setRejectReason("");
      refresh();
    } else {
      setError(res.error ?? "Unable to reject deposit.");
    }
  }

  const sorted = useMemo(() => {
    return [...deposits].sort((a, b) => {
      const rank = { pending: 0, rejected: 1, approved: 2 };
      const aR = rank[a.status] ?? 3;
      const bR = rank[b.status] ?? 3;
      if (aR !== bR) return aR - bR;
      return b.createdAt - a.createdAt;
    });
  }, [deposits]);

  const stats = useMemo(() => {
    const pending = sorted.filter((d) => d.status === "pending");
    const approved = sorted.filter((d) => d.status === "approved");
    return {
      pendingCount: pending.length,
      pendingCoins: pending.reduce((acc, d) => acc + (d.coins ?? 0), 0),
      approvedCount: approved.length,
      approvedCoins: approved.reduce((acc, d) => acc + (d.coins ?? 0), 0),
    };
  }, [sorted]);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold text-white">Coin deposits</h1>
        <p className="mt-1 text-sm text-white/60">
          Confirm bank transfers and credit SherryBlossom Coin. Pending requests are prioritized.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Pending count" value={stats.pendingCount} color="text-sherryblossom-gold" />
        <StatTile label="Pending coins" value={`${stats.pendingCoins.toLocaleString()} SBC`} color="text-sherryblossom-pink" />
        <StatTile label="Approved count" value={stats.approvedCount} color="text-green-300" />
        <StatTile label="Approved coins" value={`${stats.approvedCoins.toLocaleString()} SBC`} color="text-sherryblossom-gold" />
      </div>

      {error ? (
        <div className="rounded-xl border border-red-400/30 bg-red-500/10 text-red-200 p-3 text-xs flex items-center gap-2">
          <AlertTriangle size={14} /> {error}
        </div>
      ) : null}

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] uppercase tracking-wide text-white/50 flex items-center gap-1">
              <Filter size={12} /> Filters
            </span>
            <div className="flex gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
              {STATUSES.map((s) => (
                <button
                  key={s.key}
                  onClick={() => setStatusFilter(s.key)}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-xs font-medium transition",
                    statusFilter === s.key
                      ? "bg-sherryblossom-gold/20 text-sherryblossom-gold border border-sherryblossom-gold/40"
                      : "text-white/70 hover:text-white hover:bg-white/5",
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/40"
              />
              <Input
                placeholder="Search user, email, reference…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && refresh()}
                className="pl-8 h-8 text-xs min-w-[200px]"
              />
            </div>
            <Button size="xs" onClick={refresh}>
              Apply
            </Button>
          </div>
          <div className="text-xs text-white/60">
            {sorted.length.toLocaleString()} deposits shown
          </div>
        </CardHeader>
        <CardContent>
          {loading && sorted.length === 0 ? (
            <div className="text-center text-white/60 py-8 text-sm">Loading deposits…</div>
          ) : sorted.length === 0 ? (
            <div className="text-center text-white/60 py-8 text-sm">
              No deposits match your filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-[10px] uppercase tracking-wide text-white/50 border-b border-white/5">
                    <th className="py-2.5 pr-2 min-w-[160px]">User</th>
                    <th className="py-2.5 pr-2 min-w-[120px]">Amount</th>
                    <th className="py-2.5 pr-2 min-w-[180px]">Reference</th>
                    <th className="py-2.5 pr-2 min-w-[150px]">Dates</th>
                    <th className="py-2.5 pr-2">Status</th>
                    <th className="py-2.5 pr-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((d) => (
                    <tr
                      key={d.id}
                      className={cn(
                        "border-t border-white/5",
                        d.status === "pending" ? "bg-sherryblossom-gold/[0.04]" : "",
                      )}
                    >
                      <td className="py-3 pr-2">
                        <Link
                          href={`/admin/users/${d.userId}`}
                          className="flex items-center gap-2 -mx-2 px-2 py-1 rounded-lg hover:bg-white/5"
                        >
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-white shrink-0">
                            {(d.userName ?? "U").slice(0, 1).toUpperCase()}
                          </span>
                          <div className="min-w-0">
                            <div className="truncate text-sm font-medium text-white">
                              {d.userName ?? "User"}
                            </div>
                            <div className="truncate text-[11px] text-white/50">
                              {d.userEmail ?? ""}
                            </div>
                          </div>
                        </Link>
                      </td>
                      <td className="py-3 pr-2">
                        <div className="text-sm font-semibold text-white">
                          {d.coins.toLocaleString()} SBC
                        </div>
                        <div className="text-[11px] text-white/50">
                          Paid ₦{d.amountNgn.toLocaleString()}
                        </div>
                      </td>
                      <td className="py-3 pr-2">
                        <div className="text-white/80 font-mono truncate max-w-[180px]" title={d.reference}>
                          {d.reference}
                        </div>
                        {d.proof ? (
                          <div className="text-[11px] text-white/50 truncate max-w-[180px]" title={d.proof}>
                            {d.proof}
                          </div>
                        ) : null}
                      </td>
                      <td className="py-3 pr-2 text-white/70">
                        <div className="text-[11px]">
                          <span className="text-white/50">Requested:</span>{" "}
                          {formatDateTime(d.createdAt)}
                        </div>
                        {d.processedAt ? (
                          <div className="text-[11px] mt-0.5">
                            <span className="text-white/50">
                              {d.status === "approved" ? "Approved:" : "Rejected:"}
                            </span>{" "}
                            {formatDateTime(d.processedAt)}
                          </div>
                        ) : null}
                      </td>
                      <td className="py-3 pr-2">
                        <StatusPill status={d.status} />
                      </td>
                      <td className="py-3 pr-2 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {d.status === "pending" ? (
                            <>
                              <Button
                                size="xs"
                                onClick={() => {
                                  setError(null);
                                  setApproveOpen(d);
                                }}
                                loading={busy === `approve-${d.id}`}
                              >
                                <CheckCircle2 size={12} /> Approve
                              </Button>
                              <Button
                                size="xs"
                                variant="danger"
                                onClick={() => {
                                  setError(null);
                                  setRejectOpen(d);
                                  setRejectReason("");
                                }}
                                loading={busy === `reject-${d.id}`}
                              >
                                <XCircle size={12} /> Reject
                              </Button>
                            </>
                          ) : (
                            <Link href={`/admin/users/${d.userId}`}>
                              <Button size="xs" variant="outline">
                                <UserCheck size={12} /> View user
                              </Button>
                            </Link>
                          )}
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
        open={!!approveOpen}
        onOpenChange={(o) => !o && setApproveOpen(null)}
        title={`Approve deposit #${approveOpen?.id.slice(0, 8) ?? ""}`}
        description="Confirming credits the user's wallet balance and writes an audit log entry."
        footer={
          <>
            <Button variant="outline" onClick={() => setApproveOpen(null)}>Cancel</Button>
            <Button
              loading={!!approveOpen && busy === `approve-${approveOpen.id}`}
              onClick={handleApprove}
            >
              <CheckCircle2 size={14} /> Confirm & credit
            </Button>
          </>
        }
      >
        {approveOpen ? (
          <div className="space-y-3 text-xs">
            <div className="glass !p-3 grid grid-cols-2 gap-3">
              <Mini label="Coins to credit" value={`${approveOpen.coins.toLocaleString()} SBC`} />
              <Mini label="Amount paid" value={`₦${approveOpen.amountNgn.toLocaleString()}`} />
              <Mini label="User" value={approveOpen.userName ?? approveOpen.userId} />
              <Mini label="Reference" value={approveOpen.reference} />
            </div>
            <div className="rounded-xl border border-green-400/20 bg-green-500/10 p-3 text-green-300 flex items-start gap-2">
              <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
              <div>
                Only approve after you have verified the bank transfer landed in the platform account.
              </div>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={!!rejectOpen}
        onOpenChange={(o) => !o && setRejectOpen(null)}
        title={`Reject deposit #${rejectOpen?.id.slice(0, 8) ?? ""}`}
        description="A reason is mandatory and is recorded in the audit log."
        footer={
          <>
            <Button variant="outline" onClick={() => setRejectOpen(null)}>Cancel</Button>
            <Button
              variant="danger"
              loading={!!rejectOpen && busy === `reject-${rejectOpen.id}`}
              onClick={handleReject}
              disabled={rejectReason.trim().length < 3}
            >
              <XCircle size={14} /> Confirm reject
            </Button>
          </>
        }
      >
        {rejectOpen ? (
          <div className="space-y-3 text-xs">
            <div className="glass !p-3 grid grid-cols-2 gap-3">
              <Mini label="Amount" value={`₦${rejectOpen.amountNgn.toLocaleString()}`} />
              <Mini label="User" value={rejectOpen.userName ?? rejectOpen.userId} />
            </div>
            <div>
              <label className="text-[11px] uppercase tracking-wide text-white/60 mb-1 block">
                Rejection reason (minimum 3 characters)
              </label>
              <Textarea
                rows={4}
                placeholder="Why is this deposit being rejected? (payment not received, amount mismatch, duplicate…)"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
              {rejectReason && rejectReason.trim().length < 3 ? (
                <div className="mt-1 text-[11px] text-red-300">
                  Please enter a valid rejection reason.
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

function StatTile({
  label,
  value,
  color,
}: {
  label: string;
  value: string | number;
  color: string;
}) {
  return (
    <div className="glass !p-3 flex flex-col gap-1">
      <div className="text-[10px] uppercase tracking-wide text-white/50">{label}</div>
      <div className={cn("text-sm font-semibold truncate", color)}>{value}</div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wide text-white/50">{label}</div>
      <div className="text-sm font-semibold text-white truncate">{value}</div>
    </div>
  );
}

function StatusPill({ status }: { status: DepositDoc["status"] }) {
  const cls =
    status === "approved"
      ? "bg-green-500/15 text-green-300 border-green-400/30"
      : status === "rejected"
      ? "bg-red-500/15 text-red-300 border-red-400/30"
      : "bg-yellow-500/15 text-yellow-300 border-yellow-400/30";
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] uppercase", cls)}>
      {status === "approved" ? (
        <><CheckCircle2 size={10} /> Approved</>
      ) : status === "rejected" ? (
        <><XCircle size={10} /> Rejected</>
      ) : (
        <><Clock size={10} /> Pending</>
      )}
    </span>
  );
}
