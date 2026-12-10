"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Check, Crown, Sparkles, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import {
  registerSchema,
  REGISTER_COUNTRIES,
} from "@/lib/validations/schemas";
import {
  createSessionFromIdToken,
  signInWithEmailAndPassword,
} from "@/hooks/useFirebaseAuth";
import {
  registerUserAction,
  sendVerificationEmailAction,
  lookupReferrerAction,
  listRegistrationPlansAction,
  recordReferralClickAction,
} from "@/server/actions/authActions";
import { cn, formatAPN, formatDualCurrencyLine } from "@/lib/utils";
import type { PlanDoc } from "@/types";

export const dynamic = "force-dynamic";

type FormValues = z.infer<typeof registerSchema>;

const COUNTRY_OPTIONS = REGISTER_COUNTRIES.map((c) => ({
  value: c.name,
  label: `${c.name} (${c.dialCode})`,
}));

const COUNTRY_DIAL_CODES: Record<string, string> = Object.fromEntries(
  REGISTER_COUNTRIES.map((c) => [c.name, c.dialCode]),
);

function RegisterContent() {
  const router = useRouter();
  const params = useSearchParams();
  const refCode = params.get("ref") ?? "";
  const refNameFromUrl = params.get("ref_name") ?? "";
  const prefillName = params.get("name") ?? "";
  const prefillEmail = params.get("email") ?? "";
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [referrerName, setReferrerName] = useState<string | null>(
    refNameFromUrl || null,
  );
  const [referrerIsCoach, setReferrerIsCoach] = useState(false);
  const [plans, setPlans] = useState<PlanDoc[]>([]);

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: prefillName,
      email: prefillEmail,
      phone: "",
      country: "",
      password: "",
      confirmPassword: "",
      referralCode: refCode,
      planId: "",
    },
  });

  const selectedPlanId = watch("planId");
  const selectedCountry = watch("country");

  useEffect(() => {
    // Keep the form in sync with the URL on every arrival (including the
    // Google login redirect, which carries no `ref`). Always assign the
    // referral code so the field starts empty when there is no `ref`,
    // overriding any browser-restored or autofilled value.
    setValue("referralCode", refCode);
    if (prefillName) setValue("name", prefillName);
    if (prefillEmail) setValue("email", prefillEmail);
  }, [refCode, prefillName, prefillEmail, setValue]);

  // Show the owner of the referral code so the new user can see who invited
  // them. The name arrives on the link (`ref_name`) and is confirmed against
  // the database lookup.
  useEffect(() => {
    setReferrerName(refNameFromUrl || null);
    if (!refCode) return;
    let active = true;
    lookupReferrerAction(refCode)
      .then((res) => {
        if (!active) return;
        if (res.ok && res.name) {
          setReferrerName(res.name);
          setReferrerIsCoach(res.isCoach);
        } else if (!refNameFromUrl) {
          setReferrerName(null);
          setReferrerIsCoach(false);
        }
      })
      .catch(() => {
        // keep whatever the link provided
      });
    return () => {
      active = false;
    };
  }, [refCode, refNameFromUrl]);

  // Record one click per session when this browser opens a referral link, so
  // the referrer's "Clicks" stat reflects real visits to their link.
  useEffect(() => {
    if (!refCode) return;
    const key = `ref_click_${refCode}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // sessionStorage unavailable (e.g. private mode) — still record once
    }
    recordReferralClickAction(refCode).catch(() => {
      // clicking is best-effort; never block registration
    });
  }, [refCode]);

  // Load the plans offered at registration. The user must pick one explicitly.
  useEffect(() => {
    let active = true;
    listRegistrationPlansAction()
      .then((res) => {
        if (!active) return;
        setPlans(res);
      })
      .catch(() => {
        // leave the plan section empty when plans can't be loaded
      });
    return () => {
      active = false;
    };
  }, []);

  const onSubmit = useCallback(
    async (v: FormValues) => {
      setSubmitting(true);
      setServerError(null);
      try {
        const result = await registerUserAction(v);
        if (!result.ok) {
          const fieldErr = result.error as Record<string, string[]>;
          if (fieldErr) {
            for (const [key, messages] of Object.entries(fieldErr)) {
              if (key === "_") continue;
              const msg = Array.isArray(messages) ? messages[0] : String(messages);
              if (msg) setError(key as keyof FormValues, { message: msg });
            }
            if (fieldErr._) setServerError(fieldErr._[0]);
          } else {
            setServerError("Unable to create account");
          }
          return;
        }

        let cred;
        const maxAttempts = 3;
        for (let attempt = 1; attempt <= maxAttempts; attempt++) {
          try {
            cred = await signInWithEmailAndPassword(v.email, v.password);
            break;
          } catch (signInErr: any) {
            const code = signInErr?.code ?? "";
            const msg = signInErr?.message ?? "";
            const retryable =
              code === "auth/user-not-found" ||
              /user-not-found|internal-error|network-request-failed/i.test(msg);
            if (!retryable || attempt === maxAttempts) {
              throw signInErr;
            }
            await new Promise<void>((res) => setTimeout(res, attempt * 600));
          }
        }
        if (!cred) {
          throw new Error("Unable to sign in after registration");
        }
        const idToken = await cred.user.getIdToken(true);
        await createSessionFromIdToken(idToken);
        let vEmailErr: string | undefined;
        let localWarn: string | undefined;
        let localLink: string | undefined;
        try {
          const sendRes: any = await sendVerificationEmailAction({ idToken });
          if (sendRes?.error) vEmailErr = sendRes.error;
          if (sendRes?.warning) localWarn = sendRes.warning;
          if (sendRes?.directLink) localLink = sendRes.directLink;
        } catch (e: any) {
          vEmailErr = e?.message ?? "Unable to send verification";
        }
        const searchParams = new URLSearchParams();
        if (vEmailErr) searchParams.set("err", vEmailErr);
        if (localWarn) searchParams.set("warn", localWarn);
        if (localLink) searchParams.set("link", localLink);
        const qs = searchParams.toString();
        router.push("/verify" + (qs ? `?${qs}` : ""));
      } catch (e: any) {
        const msg: string = e?.message ?? "Registration failed";
        if (/email.*already/i.test(msg)) {
          setError("email", { message: "Email already registered" });
        } else if (/weak-password|password/i.test(msg)) {
          setError("password", { message: msg });
        } else {
          setServerError(msg);
        }
      } finally {
        setSubmitting(false);
      }
    },
    [setError, router],
  );

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Create your account</h1>
        <p className="mt-1 text-sm text-white/60">
          Start earning SBC coins today. Fields marked with * are required.
        </p>
      </div>

      {referrerName && referrerIsCoach ? (
        <div className="flex items-center gap-3 rounded-xl border border-sherryblossom-gold/40 bg-sherryblossom-gold/10 p-3 text-sm">
          <Crown size={18} className="shrink-0 text-sherryblossom-gold" />
          <span className="text-white/85">
            You will be registered under coach{" "}
            <span className="font-semibold text-white">{referrerName}</span>.
          </span>
        </div>
      ) : referrerName ? (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3 text-sm">
          <UserCheck size={18} className="shrink-0 text-emerald-400" />
          <span className="text-white/85">
            You were referred by{" "}
            <span className="font-semibold text-white">{referrerName}</span>
          </span>
        </div>
      ) : null}

      {serverError ? (
        <div className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-200">
          {serverError}
        </div>
      ) : null}

      <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
        <Input
          label="Full name *"
          placeholder="Adaeze Nwosu"
          error={errors.name?.message}
          {...register("name")}
        />
        <Input
          label="Email *"
          type="email"
          placeholder="adaeze@example.com"
          error={errors.email?.message}
          {...register("email")}
        />
        <Select
          label="Country *"
          placeholder="Select your country"
          options={COUNTRY_OPTIONS}
          error={errors.country?.message}
          {...register("country")}
          onChange={(country) => {
            setValue("country", country, { shouldValidate: true });
            const dialCode = COUNTRY_DIAL_CODES[country];
            if (dialCode) {
              setValue("phone", `${dialCode} `, { shouldValidate: true });
            }
          }}
        />
        <Input
          label="Phone *"
          placeholder="+234 801 234 5678"
          error={errors.phone?.message}
          {...register("phone")}
        />
        <Input
          label="Password *"
          type="password"
          placeholder="At least 8 chars, 1 uppercase, 1 number"
          error={errors.password?.message}
          {...register("password")}
        />
        <Input
          label="Confirm password *"
          type="password"
          placeholder="Re-enter your password"
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />
        <Input
          label="Referral code *"
          placeholder="e.g. K77UHTTD"
          autoComplete="off"
          error={errors.referralCode?.message}
          {...register("referralCode")}
        />

        <div className="rounded-xl border border-sherryblossom-gold/40 bg-sherryblossom-gold/10 p-3 text-sm text-sherryblossom-gold">
          Don&apos;t have a referral code? A referral code is required to
          register.{" "}
          <Link href="/coaches" className="underline underline-offset-2 hover:text-white">
            Please contact a coach to obtain one before creating your account.
          </Link>
        </div>

        <input type="hidden" {...register("planId")} />

        <div className="flex flex-col gap-2">
          <div>
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-white">
              <Sparkles size={15} className="text-sherryblossom-gold" />
              Choose a plan *
            </h2>
            <p className="mt-0.5 text-xs text-white/60">
              You must select a plan to continue. Paid plans are activated by
              support once payment is confirmed.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            {plans.map((plan) => {
              const selected = selectedPlanId === plan.id;
              return (
                <button
                  key={plan.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    setValue("planId", plan.id, { shouldValidate: true })
                  }
                  className={cn(
                    "flex w-full items-start gap-3 rounded-xl border p-3 text-left transition",
                    selected
                      ? "border-sherryblossom-gold bg-sherryblossom-gold/10"
                      : "border-white/10 bg-white/5 hover:border-white/25",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                      selected
                        ? "bg-sherryblossom-gold text-sherryblossom-bg-dark"
                        : "bg-white/10 text-sherryblossom-gold",
                    )}
                  >
                    {selected ? <Check size={16} /> : <Crown size={16} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">
                        {plan.name}
                      </span>
                      <span className="text-sm font-semibold text-sherryblossom-gold">
                        {plan.price === 0
                          ? "Free"
                          : formatDualCurrencyLine(
                              plan.price,
                              selectedCountry || undefined,
                            )}
                      </span>
                    </span>
                    <span className="mt-0.5 block text-xs text-white/60">
                      Earns {formatAPN(plan.hourlyRate)} per hour
                    </span>
                    {plan.features?.length ? (
                      <span className="mt-1 block text-xs text-white/50">
                        {plan.features.slice(0, 3).join(" · ")}
                      </span>
                    ) : null}
                  </span>
                </button>
              );
            })}
            {plans.length === 0 ? (
              <p className="text-xs text-white/50">Loading plans…</p>
            ) : null}
          </div>
          {errors.planId ? (
            <span className="text-xs text-red-400">{errors.planId.message}</span>
          ) : null}
        </div>

        <Button type="submit" size="lg" loading={submitting} className="mt-2 w-full">
          {submitting ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <div className="text-center text-sm text-white/70">
        Already have an account?{" "}
        <Link href="/login" className="text-sherryblossom-gold hover:underline">
          Sign in
        </Link>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterContent />
    </Suspense>
  );
}
