"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Chrome, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { PasswordInput } from "@/components/ui/PasswordInput";
import { loginSchema } from "@/lib/validations/schemas";
import { z } from "zod";
import {
  createSessionFromIdToken,
  getAuthCurrentUser,
  signInWithCustomTokenClient,
  signInWithEmailAndPassword,
  signInWithGooglePopup,
  signOutClient,
} from "@/hooks/useFirebaseAuth";
import {
  getCurrentSession,
  resolveLoginIdentifierAction,
  syncGoogleUserDocAction,
} from "@/server/actions/authActions";

export const dynamic = "force-dynamic";

type LoginValues = z.infer<typeof loginSchema>;

function LoginContent() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") ?? "/dashboard";
  const justVerified = params.get("verified") === "1";
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError: setFieldError,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: "", password: "" },
  });

  async function onSubmit(v: LoginValues) {
    setSubmitting(true);
    setError(null);
    try {
      // Both members and coaches may sign in with their email or username.
      const resolved = await resolveLoginIdentifierAction(v.identifier);
      if (!resolved.ok || !resolved.email) {
        setFieldError("identifier", {
          message: "No account found with that email or username",
        });
        return;
      }
      const cred = await signInWithEmailAndPassword(resolved.email, v.password);
      const idToken = await cred.user.getIdToken(true);
      await createSessionFromIdToken(idToken);
      const sess = await getCurrentSession();
      if (sess?.status === "banned") {
        router.push("/blocked");
        return;
      }
      if (sess?.role === "coach") {
        router.push("/dashboard");
        return;
      }
      if (!sess?.emailVerified) {
        router.push("/verify");
        return;
      }
      router.push(next);
    } catch (e: any) {
      const msg = e?.message ?? "Sign-in failed";
      if (/user-not-found|invalid-email/i.test(msg)) {
        setFieldError("identifier", { message: "Invalid email or password" });
      } else if (/wrong-password/i.test(msg)) {
        setFieldError("password", { message: "Invalid password" });
      } else {
        setError(msg);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogle() {
    setGoogleLoading(true);
    setError(null);
    try {
      // The Google account details. Populated from the popup result, or from
      // the account-conflict error when the email already belongs to an
      // email + password account.
      let googleUid: string | undefined;
      let googleName: string | undefined;
      let googleEmail = "";

      try {
        const cred = await signInWithGooglePopup();
        googleUid = cred.user.uid;
        googleName = cred.user.displayName ?? undefined;
        googleEmail = cred.user.email ?? "";
      } catch (e: any) {
        const conflictEmail: string = e?.email ?? e?.customData?.email ?? "";
        const isConflict =
          e?.code === "auth/account-exists-with-different-credential" ||
          /account-exists-with-different-credential/i.test(e?.message ?? "");
        if (isConflict && conflictEmail) {
          // Continue with the email so the existing account can be reconciled.
          googleEmail = conflictEmail;
        } else {
          throw e;
        }
      }

      if (!googleEmail) {
        setError("We couldn't read your Google email address. Please try again.");
        return;
      }

      const syncRes = await syncGoogleUserDocAction({
        uid: googleUid,
        name: googleName,
        email: googleEmail,
      });

      // Only pre-registered users may complete Google sign-in.
      // Unregistered Google accounts are routed to the registration page.
      if (!syncRes.existed) {
        await signOutClient();
        const params = new URLSearchParams({
          name: googleName ?? "",
          email: googleEmail,
        });
        router.push(`/register?${params.toString()}`);
        return;
      }

      // When the Google account differs from the stored profile (e.g. the
      // member signed up with email + password), sign in as the existing
      // account using a short-lived custom token minted by the server.
      let idToken: string;
      if (syncRes.customToken) {
        const linked = await signInWithCustomTokenClient(syncRes.customToken);
        idToken = await linked.user.getIdToken(true);
      } else {
        const current = getAuthCurrentUser();
        if (!current) {
          setError("Google sign-in failed. Please try again.");
          return;
        }
        idToken = await current.getIdToken(true);
      }

      await createSessionFromIdToken(idToken);
      const sess = await getCurrentSession();
      if (sess?.status === "banned") {
        router.push("/blocked");
        return;
      }
      if (sess?.role === "coach") {
        router.push("/dashboard");
        return;
      }
      if (!sess?.emailVerified) {
        router.push("/verify");
        return;
      }
      router.push(next);
    } catch (e: any) {
      if (/popup-closed-by-user|cancelled/i.test(e?.message ?? "")) {
        // silently ignore
      } else {
        setError(e?.message ?? "Google sign-in failed");
      }
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold text-white">Welcome back</h1>
        <p className="mt-1 text-sm text-white/60">
          Sign in to continue earning SBC coins.
        </p>
      </div>

      {justVerified ? (
        <div className="flex items-start gap-2 rounded-xl border border-green-400/40 bg-green-500/10 p-3 text-sm text-green-200">
          <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
          <div>
            <div className="font-medium">Email verified</div>
            <div className="mt-0.5 opacity-90">
              Your email has been verified. Please sign in to continue.
            </div>
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-200">
          {error}
        </div>
      ) : null}

      <form className="flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)}>
        <Input
          label="Email or username"
          type="text"
          placeholder="you@example.com or username"
          autoComplete="username"
          error={errors.identifier?.message}
          {...register("identifier")}
        />
        <PasswordInput
          label="Password"
          placeholder="••••••••"
          error={errors.password?.message}
          {...register("password")}
        />
        <Button type="submit" size="lg" loading={submitting} className="mt-1 w-full">
          {submitting ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <div className="flex items-center gap-3 py-1">
        <div className="h-px flex-1 bg-white/15" />
        <span className="text-xs uppercase tracking-wide text-white/50">or</span>
        <div className="h-px flex-1 bg-white/15" />
      </div>

      <Button
        variant="outline"
        size="lg"
        onClick={handleGoogle}
        loading={googleLoading}
      >
        <Chrome size={18} className="text-sherryblossom-gold" />
        {googleLoading ? "Continuing with Google…" : "Continue with Google"}
      </Button>

      <div className="grid grid-cols-2 gap-4 pt-2 text-center text-sm text-white/60">
        <div>
          No account?{" "}
          <Link href="/register" className="text-sherryblossom-gold hover:underline">
            Create one
          </Link>
        </div>
        <div className="text-right">
          <Link href="/forgot-password" className="text-white/60 hover:text-white/90">
            Forgot password?
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginContent />
    </Suspense>
  );
}
