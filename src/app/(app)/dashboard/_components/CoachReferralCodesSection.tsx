"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import {
  KeyRound,
  Copy,
  Check,
  Crown,
  Clock,
  CheckCircle2,
  XCircle,
  Users,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/Toast";
import { cn, formatDateTime } from "@/lib/utils";
import {
  getMyReferralCodeStateAction,
  requestReferralCodePackAction,
  type CoachReferralState,
} from "@/server/actions/coachActions";
import type { ReferralCodeType } from "@/types";

const STATUS_STYLES: Record<string, string> = {
  pending: "border-amber-400/40 bg-amber-500/10 text-amber-300",
  paid: "border-sky-400/40 bg-sky-500/10 text-sky-300",
  sent: "border-emerald-400/40 bg-emerald-500/10 text-emerald-300",
  rejected: "border-red-400/40 bg-red-500/10 text-red-300",
};

function statusIcon(status: string) {
  if (status === "sent") return <CheckCircle2 size={12} />;
  if (status === "rejected") return <XCircle size={12} />;
  return <Clock size={12} />;
}

export function CoachReferralCodesSection() {
  const { toast } = useToast();
  const [, startTx] = useTransition();
  const [loading, setLoading] = useState(true);
  const [state, setState] = useState<CoachReferralState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [packageId, setPackageId] = useState("");
  const [type, setType] = useState<ReferralCodeType>("direct");
  const [note, setNote] = useState("");
  const [requesting, setRequesting] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    startTx(async () => {
      const res = await getMyReferralCodeStateAction();
      if (res.ok) {
        setState(res.data);
        setError(null);
        setPackageId((prev) => prev || res.data.packages[0]?.id || "");
      } else {
        setError(res.error);
      }
      setLoading(false);
    });
  }, []);

  useEffect(load, [load]);

  async function handleCopy(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(code);
      setTimeout(() => setCopied((c) => (c === code ? null : c)), 1500);
    } catch {
      // clipboard unavailable
    }
  }

  async function handleRequest() {
    if (!packageId) return;
    setRequesting(true);
    try {
      const res = await requestReferralCodePackAction({
        packageId,
        type,
        note: note.trim() || undefined,
      });
      if (res.ok) {
        toast({
          variant: "success",
          title: "Request submitted",
          description:
            "An admin will confirm your payment and send the codes to you.",
        });
        setNote("");
        load();
      } else {
        toast({
          variant: "error",
          title: "Request failed",
          description: res.error,
        });
      }
    } catch {
      toast({
        variant: "error",
        title: "Request failed",
        description: "Please try again.",
      });
    } finally {
      setRequesting(false);
    }
  }

  const selectedPkg = state?.packages.find((p) => p.id === packageId);
  const activeCodes = (state?.codes ?? []).filter((c) => c.status === "active");
  const usedCodes = (state?.codes ?? []).filter((c) => c.status === "used");

  return (
    <section>
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <KeyRound size={18} className="text-sherryblossom-gold" />
              Referral codes
            </CardTitle>
            <p className="mt-0.5 text-sm text-white/60">
              Buy packs of direct or indirect codes, then share them with your
              network.
            </p>
          </div>
          <Crown size={20} className="text-sherryblossom-gold" />
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {loading ? (
            <p className="py-6 text-center text-sm text-white/50">Loading…</p>
          ) : error ? (
            <p className="py-6 text-center text-sm text-white/50">{error}</p>
          ) : (
            <>
              {/* Balances */}
              <div className="grid grid-cols-2 gap-3">
                <div className="glass inline-flex flex-col gap-0.5 rounded-xl px-3 py-2">
                  <span className="text-xs text-white/60">Direct codes left</span>
                  <span className="text-lg font-semibold text-white">
                    {state?.directRemaining ?? 0}
                  </span>
                </div>
                <div className="glass inline-flex flex-col gap-0.5 rounded-xl px-3 py-2">
                  <span className="text-xs text-white/60">
                    Indirect codes left
                  </span>
                  <span className="text-lg font-semibold text-white">
                    {state?.indirectRemaining ?? 0}
                  </span>
                </div>
              </div>

              {/* Request form */}
              <div className="rounded-xl border border-white/10 bg-white/5 p-4">
                <p className="mb-3 text-sm font-semibold text-white">
                  Request a new pack
                </p>
                {state && state.packages.length > 0 ? (
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-wrap gap-2">
                      {state.packages.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setPackageId(p.id)}
                          className={cn(
                            "rounded-xl border px-3 py-2 text-left text-sm transition",
                            packageId === p.id
                              ? "border-sherryblossom-gold bg-sherryblossom-gold/10 text-white"
                              : "border-white/10 bg-white/5 text-white/70 hover:border-white/25",
                          )}
                        >
                          <span className="block font-medium">{p.label}</span>
                          <span className="block text-xs text-white/60">
                            ₦{p.priceNgn.toLocaleString()} · {p.codeCount} codes
                          </span>
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-white/60">Code type:</span>
                      {(["direct", "indirect"] as ReferralCodeType[]).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setType(t)}
                          className={cn(
                            "rounded-lg border px-3 py-1.5 text-xs font-medium capitalize transition",
                            type === t
                              ? "border-sherryblossom-gold bg-sherryblossom-gold/10 text-white"
                              : "border-white/10 bg-white/5 text-white/60 hover:text-white",
                          )}
                        >
                          {t}
                        </button>
                      ))}
                    </div>

                    <Textarea
                      rows={2}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Optional note (e.g. payment reference)…"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-white/50">
                        {selectedPkg
                          ? `Pay ₦${selectedPkg.priceNgn.toLocaleString()} by bank transfer, then submit.`
                          : "Select a pack to continue."}
                      </p>
                      <Button
                        onClick={handleRequest}
                        disabled={!packageId}
                        loading={requesting}
                      >
                        Request codes
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-white/50">
                    No packs are available right now. Please check back later.
                  </p>
                )}
              </div>

              {/* Issued codes */}
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-white">
                  <Users size={14} className="text-sherryblossom-gold" /> My codes
                </p>
                {activeCodes.length === 0 ? (
                  <p className="text-sm text-white/50">
                    No active codes yet. Request a pack above.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {activeCodes.map((c) => (
                      <li
                        key={c.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2"
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm text-white">
                            {c.code}
                          </span>
                          <span
                            className={cn(
                              "rounded-full border px-2 py-0.5 text-[10px] uppercase",
                              c.type === "indirect"
                                ? "border-sky-400/40 bg-sky-500/10 text-sky-300"
                                : "border-sherryblossom-gold/40 bg-sherryblossom-gold/10 text-sherryblossom-gold",
                            )}
                          >
                            {c.type}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy(c.code)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1 text-xs text-white/80 transition hover:bg-white/10"
                        >
                          {copied === c.code ? (
                            <>
                              <Check size={12} className="text-emerald-400" />{" "}
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy size={12} /> Copy
                            </>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {usedCodes.length > 0 ? (
                  <ul className="mt-2 space-y-2">
                    {usedCodes.map((c) => (
                      <li
                        key={c.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2"
                      >
                        <div className="flex items-center gap-2">
                          <CheckCircle2
                            size={14}
                            className="text-emerald-400"
                          />
                          <span className="font-mono text-sm text-white/50 line-through">
                            {c.code}
                          </span>
                          <span
                            className={cn(
                              "rounded-full border px-2 py-0.5 text-[10px] uppercase opacity-70",
                              c.type === "indirect"
                                ? "border-sky-400/40 bg-sky-500/10 text-sky-300"
                                : "border-sherryblossom-gold/40 bg-sherryblossom-gold/10 text-sherryblossom-gold",
                            )}
                          >
                            {c.type}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] uppercase text-emerald-300">
                          <CheckCircle2 size={12} /> Used
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>

              {/* Request history */}
              {state && state.requests.length > 0 ? (
                <div>
                  <p className="mb-2 text-sm font-semibold text-white">
                    Request history
                  </p>
                  <ul className="space-y-2">
                    {state.requests.map((r) => (
                      <li
                        key={r.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm text-white/90">
                            {r.packageLabel} ·{" "}
                            <span className="capitalize">{r.type}</span>
                          </p>
                          <p className="text-xs text-white/50">
                            ₦{r.priceNgn.toLocaleString()} ·{" "}
                            {formatDateTime(r.createdAt)}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] uppercase",
                            STATUS_STYLES[r.status] ??
                              "border-white/10 bg-white/5 text-white/60",
                          )}
                        >
                          {statusIcon(r.status)} {r.status}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>
    </section>
  );
}

export default CoachReferralCodesSection;
