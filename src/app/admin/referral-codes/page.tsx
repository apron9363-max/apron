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
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/utils";
import {
  adminListUsersAction,
  adminListCoachesAction,
  adminGenerateUserReferralCodeAction,
  adminGenerateCoachReferralCodeAction,
} from "@/server/actions/adminActions";
import type { UserDoc, CoachDoc } from "@/types";

type Tab = "users" | "coaches";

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
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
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
        if (tab === "users") {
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
        if (tab === "users") setUsers([]);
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
          Select an account below, then click <b>Generate referral code</b>.
          Codes are only issued here — they are never created automatically.
        </p>

        {/* Tab switch */}
        <div className="mb-4 inline-flex rounded-xl border border-white/10 bg-white/5 p-1">
          {(["users", "coaches"] as Tab[]).map((t) => (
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
              {t === "users" ? <Users size={14} /> : <GraduationCap size={14} />}
              {t === "users" ? "Users" : "Coaches"}
            </button>
          ))}
        </div>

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
      </CardContent>
    </Card>
  );
}
