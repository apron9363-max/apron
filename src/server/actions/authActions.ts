"use server";

import * as z from "zod";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import {
  createUserDoc,
  getUser,
  getUserByEmail,
  getUserByName,
  getUserByUsername,
  getCoachByReferralCode,
  getCoachByEmail,
  getCoachByName,
  getCoachByUsername,
  isUsernameTaken,
  incrementCoachReferrals,
  updateUser,
  createEarning,
  getAdminDb,
  getSettings,
  getPlan,
  listPlans,
  getReferralCode,
  reserveReferralCode,
  setReferralCodeUsedBy,
  releaseReferralCode,
  processReferralLevelUps,
} from "@/lib/firestore";
import { getAdminAuth } from "@/firebase/admin";
import {
  registerSchema,
  userIdSchema,
} from "@/lib/validations/schemas";
import {
  DEFAULT_COACH_INDIRECT_BONUS,
  DEFAULT_INDIRECT_REFERRAL_BONUS,
  DEFAULT_REFERRAL_BONUS,
  PLAN_IDS,
  COLLECTIONS,
  SITE_URL,
  SIGNUP_BALANCE_CREDIT,
  isRegistrationPlan,
} from "@/lib/constants";
import type {
  CoachDoc,
  CommissionType,
  EarningDoc,
  ReferralCodeType,
  UserDoc,
} from "@/types";
import type { FieldValue as FV } from "firebase-admin/firestore";
import { verifySessionCookie, createSessionCookie, clearSessionCookie } from "@/lib/server/session";
import {
  setAdminSessionCookie,
  clearAdminSessionCookie,
  verifyAdminCredentials,
} from "@/lib/server/adminSession";
import { buildPasswordResetEmail, buildVerificationEmail } from "@/lib/server/emails";
import { sendMail } from "@/lib/server/mailer";

const MS_30_DAYS = 30 * 24 * 60 * 60 * 1000;

type ReferralLinkOwner = { uid: string; isCoach: boolean };

type ReferralAttribution =
  | {
      ok: true;
      referredByUid: string | null;
      referredByCoachUid: string | null;
      referredByType: ReferralCodeType;
      packCodeToConsume: string | null;
      coachSignupUid: string | null;
    }
  | { ok: false; error: string };

/**
 * Resolve the owner of a referral link (`?ref_name=`) so the new user can be
 * attributed to whoever shared it. Coaches are checked first because a coach
 * also has a mirror `users` document carrying the same name.
 */
async function resolveReferralLinkOwner(
  name: string | undefined,
): Promise<ReferralLinkOwner | null> {
  const value = (name ?? "").trim();
  if (!value) return null;
  const coach = await getCoachByName(value);
  if (coach) return { uid: coach.uid, isCoach: true };
  const member = await getUserByName(value);
  if (member) return { uid: member.uid, isCoach: false };
  return null;
}

/**
 * Resolve a typed referral code (plus the optional link owner from `ref_name`)
 * to the parties who should be credited when the invitee verifies.
 *
 * - Direct codes are coach-only; they register the user under that coach, who
 *   earns the full commission.
 * - Indirect codes register the user under the member who owns the referral
 *   link, and the coach who supplied the code earns a small override. A link is
 *   therefore mandatory with an indirect code.
 * - Member-owned codes are rejected outright.
 */
async function resolveReferralAttribution(
  referralCode: string | undefined,
  referrerName: string | undefined,
): Promise<ReferralAttribution> {
  const code = (referralCode ?? "").trim();
  if (!code) {
    return {
      ok: true,
      referredByUid: null,
      referredByCoachUid: null,
      referredByType: "direct",
      packCodeToConsume: null,
      coachSignupUid: null,
    };
  }

  // Coach-issued pack codes carry their own direct / indirect type.
  const packCode = await getReferralCode(code);
  if (packCode) {
    if (packCode.status === "used") {
      return { ok: false, error: "This referral code has already been used" };
    }
    if (packCode.type === "indirect") {
      const owner = await resolveReferralLinkOwner(referrerName);
      if (!owner) {
        return {
          ok: false,
          error:
            "This referral code only works with a member's referral link. Ask the member to share their invite link and open it before registering.",
        };
      }
      return {
        ok: true,
        referredByUid: owner.uid,
        referredByCoachUid: packCode.ownerUid,
        referredByType: "indirect",
        packCodeToConsume: code,
        coachSignupUid: owner.isCoach ? owner.uid : null,
      };
    }
    return {
      ok: true,
      referredByUid: packCode.ownerUid,
      referredByCoachUid: null,
      referredByType: "direct",
      packCodeToConsume: code,
      coachSignupUid: packCode.ownerUid,
    };
  }

  // A coach's own (permanent) direct referral code.
  const coach = await getCoachByReferralCode(code);
  if (coach) {
    if (coach.status !== "active") {
      return { ok: false, error: "This coach's referral code is not active" };
    }
    return {
      ok: true,
      referredByUid: coach.uid,
      referredByCoachUid: null,
      referredByType: "direct",
      packCodeToConsume: null,
      coachSignupUid: coach.uid,
    };
  }

  // Member-owned codes cannot register a new user.
  return { ok: false, error: "Invalid referral code" };
}

export async function registerUserAction(input: z.infer<typeof registerSchema>) {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.flatten().fieldErrors };
  }
  const { name, username, email, phone, country, referralCode, referrerName, planId } =
    parsed.data;
  const normalizedUsername = username.trim().toLowerCase();

  // Usernames are the login handle, so they must be unique across members and
  // coaches (case-insensitively).
  if (await isUsernameTaken(normalizedUsername)) {
    return {
      ok: false,
      error: { username: ["This username is already taken"] },
    };
  }

  // Every plan is paid. The chosen plan is stored as a *requested* plan and an
  // admin activates it (and its hourly rate) once payment is confirmed. Until
  // then the account earns nothing (apnRate 0 below).
  let requestedPlan: string | null = null;
  if (planId && planId.trim()) {
    const plan = await getPlan(planId.trim());
    if (plan && plan.active !== false && isRegistrationPlan(plan.id)) {
      requestedPlan = plan.id;
    }
  }

  let referredByUid: string | null = null;
  let referredByCoachUid: string | null = null;
  let referredByType: ReferralCodeType = "direct";
  // Coach-issued pack codes are single-use and must be marked consumed once the
  // account is created.
  let packCodeToConsume: string | null = null;
  // The coach (if any) whose "Sign-ups" counter should rise for this referral.
  let coachSignupUid: string | null = null;
  if (referralCode && referralCode.trim()) {
    const attributed = await resolveReferralAttribution(referralCode, referrerName);
    if (!attributed.ok) {
      return { ok: false, error: { referralCode: [attributed.error] } };
    }
    referredByUid = attributed.referredByUid;
    referredByCoachUid = attributed.referredByCoachUid;
    referredByType = attributed.referredByType;
    packCodeToConsume = attributed.packCodeToConsume;
    coachSignupUid = attributed.coachSignupUid;
  }

  const auth = getAdminAuth();
  const { password } = parsed.data;

  // A brand-new Google sign-in creates the Firebase Auth account before the
  // user finishes registration. If that account has no profile document yet
  // (i.e. it was only ever created by Google, not by a completed signup),
  // adopt it and set the chosen password instead of failing.
  let adoptedUid: string | null = null;
  try {
    const preAuth = await auth.getUserByEmail(email);
    const googleOnly =
      preAuth.providerData.length > 0 &&
      preAuth.providerData.every((p) => p.providerId === "google.com");
    if (googleOnly && !(await getUser(preAuth.uid))) adoptedUid = preAuth.uid;
  } catch {
    // Not present in Firebase Auth → normal creation path below.
  }

  // Atomically claim the single-use pack code *before* creating the account so
  // two concurrent sign-ups can never redeem the same code. The claim is
  // released again if account creation fails.
  let codeReserved = false;
  if (packCodeToConsume) {
    codeReserved = await reserveReferralCode(packCodeToConsume);
    if (!codeReserved) {
      return {
        ok: false,
        error: { referralCode: ["This referral code has already been used"] },
      };
    }
  }

  try {
    const userRecord = adoptedUid
      ? await auth.updateUser(adoptedUid, {
          password,
          displayName: name,
          phoneNumber: phone.startsWith("+") ? phone : undefined,
        })
      : await auth.createUser({
          email,
          password,
          displayName: name,
          phoneNumber: phone.startsWith("+") ? phone : undefined,
          emailVerified: false,
          disabled: false,
        });

    const starter = {
      plan: PLAN_IDS.starter,
      planExpiresAt: null as number | null,
      // New accounts earn nothing until an admin activates their chosen plan.
      apnRate: 0,
      // Welcome credit so every new member starts with a spendable balance.
      balance: SIGNUP_BALANCE_CREDIT,
      taskBalance: 0,
    };

    const now = Date.now();
    await createUserDoc(userRecord.uid, {
      name,
      username: normalizedUsername,
      email,
      phone,
      country,
      role: "user",
      plan: starter.plan,
      planExpiresAt: starter.planExpiresAt,
      balance: starter.balance,
      taskBalance: starter.taskBalance,
      apnRate: starter.apnRate,
      referredBy: referredByUid,
      referralPaidOut: false,
      ...(referredByUid ? { referredByType } : {}),
      ...(referredByCoachUid ? { referredByCoach: referredByCoachUid } : {}),
      ...(requestedPlan ? { requestedPlan } : {}),
      bankDetails: null,
      status: "active",
      emailVerified: false,
      welcomeCreditAt: now,
      createdAt: now,
      updatedAt: now,
    });

    if (coachSignupUid) {
      await incrementCoachReferrals(coachSignupUid);
    }

    if (packCodeToConsume) {
      await setReferralCodeUsedBy(packCodeToConsume, userRecord.uid);
    }

    return {
      ok: true as const,
      uid: userRecord.uid,
    };
  } catch (e) {
    if (codeReserved && packCodeToConsume) {
      try {
        await releaseReferralCode(packCodeToConsume);
      } catch {
        // Best-effort: the code stays reserved if the release call fails.
      }
    }
    const msg = e instanceof Error ? e.message : "Registration failed";
    if (/email.*already/i.test(msg)) {
      return { ok: false, error: { email: ["Email already registered"] } };
    }
    if (/password/i.test(msg)) {
      return { ok: false, error: { password: [msg] } };
    }
    return { ok: false, error: { _: [msg] } };
  }
}

/**
 * Resolve the owner of a referral name so the registration page can show who
 * invited the new user. Referral links carry the referrer's display name only
 * (`ref_name`); referral codes are admin-issued and never exposed in the URL.
 * Checks coaches first (a name may belong to a coach), then regular members.
 * `isCoach` lets the page tell the new user they will be registered under that
 * coach.
 */
export async function lookupReferrerByNameAction(referrerName: string) {
  const name = (referrerName ?? "").trim();
  if (!name) return { ok: false as const, name: null, isCoach: false };
  const coach = await getCoachByName(name);
  if (coach) return { ok: true as const, name: coach.name, isCoach: true };
  const referrer = await getUserByName(name);
  if (referrer) return { ok: true as const, name: referrer.name, isCoach: false };
  return { ok: false as const, name: null, isCoach: false };
}

/**
 * The plan(s) offered on the public registration page. Only the signup plan is
 * shown — upgrades and coach-only tiers are handled elsewhere.
 */
export async function listRegistrationPlansAction() {
  const plans = await listPlans();
  return plans.filter((p) => p.active !== false && isRegistrationPlan(p.id));
}

/**
 * Resolve what the visitor typed on the login form to an email address. Accepts
 * either an email or a username belonging to a member or a coach. Public: the
 * visitor is not signed in yet, so only the resolved email is returned.
 */
export async function resolveLoginIdentifierAction(identifier: string) {
  const value = (identifier ?? "").trim();
  if (!value) return { ok: false as const, email: null };

  // Anything containing an "@" is treated as an email address.
  if (value.includes("@")) {
    return { ok: true as const, email: value.toLowerCase() };
  }

  const user = await getUserByUsername(value);
  if (user) return { ok: true as const, email: user.email };

  const coach = await getCoachByUsername(value);
  if (coach) return { ok: true as const, email: coach.email };

  return { ok: false as const, email: null };
}

/**
 * Record that someone opened a referral link. This is public (the visitor is
 * not signed in): the link owner is resolved from the referrer's name and their
 * click counter is incremented. Coaches and members share the same `users`
 * document, so a single counter covers both.
 */
export async function recordReferralClickByNameAction(referrerName: string) {
  const name = (referrerName ?? "").trim();
  if (!name) return { ok: false as const };

  let ownerUid: string | null = null;
  const coach = await getCoachByName(name);
  if (coach) ownerUid = coach.uid;
  else {
    const referrer = await getUserByName(name);
    if (referrer) ownerUid = referrer.uid;
  }
  if (!ownerUid) return { ok: false as const };

  const db = getAdminDb();
  const FieldValue = (await import("firebase-admin/firestore")).FieldValue;
  await db.collection(COLLECTIONS.users).doc(ownerUid).set(
    {
      referralClicks: (FieldValue as typeof FV).increment(1),
      updatedAt: Date.now(),
    },
    { merge: true },
  );
  return { ok: true as const };
}

export async function markEmailVerifiedAction(input: z.infer<typeof userIdSchema>) {
  const { uid } = userIdSchema.parse(input);
  const user = await getUser(uid);
  if (!user) return { ok: false, error: "User not found" };
  await updateUser(uid, { emailVerified: true });
  try {
    await getAdminAuth().updateUser(uid, { emailVerified: true });
  } catch {
    // ignore non-fatal
  }
  await applyReferralBonusForVerifiedUser(uid);
  await processReferralLevelUps(uid);
  return { ok: true as const };
}

/**
 * Pay the referral commission(s) once an invitee verifies their email.
 *
 * - Direct referrals: the coach whose code was used earns the full commission.
 * - Indirect referrals: the owner of the referral link (a member) earns the
 *   main commission, and the coach who supplied the indirect code earns a small
 *   override.
 *
 * Credits are memoised on deterministic earning IDs so a retry (or a race
 * between two verification paths) can never pay the same commission twice.
 */
export async function applyReferralBonusForVerifiedUser(uid: string) {
  const user = await getUser(uid);
  if (!user) return;
  if (!user.referredBy || user.referralPaidOut) return;

  const isIndirect = user.referredByType === "indirect";
  const linkOwnerUid = user.referredBy;
  const coachOwnerUid = isIndirect ? user.referredByCoach ?? null : null;

  const settings = await getSettings();
  const directBonus = settings?.referralBonus ?? DEFAULT_REFERRAL_BONUS;
  const indirectBonus =
    settings?.indirectReferralBonus ?? DEFAULT_INDIRECT_REFERRAL_BONUS;
  const coachOverride =
    settings?.coachIndirectBonus ?? DEFAULT_COACH_INDIRECT_BONUS;

  // uid → pending credit. Combining keeps a single write per recipient, which
  // also covers the rare case where the link owner is the coach who supplied
  // the indirect code.
  const credits = new Map<
    string,
    { amount: number; commissionType: CommissionType }
  >();
  const addCredit = (
    id: string | null,
    amount: number,
    commissionType: CommissionType,
  ) => {
    if (!id || amount <= 0) return;
    const current = credits.get(id);
    if (current) {
      credits.set(id, { amount: current.amount + amount, commissionType });
    } else {
      credits.set(id, { amount, commissionType });
    }
  };
  if (isIndirect) {
    addCredit(linkOwnerUid, indirectBonus, "indirect");
    addCredit(coachOwnerUid, coachOverride, "coach-override");
  } else {
    addCredit(linkOwnerUid, directBonus, "direct");
  }
  if (credits.size === 0) return;

  const db = getAdminDb();
  const inviteeRef = db.collection(COLLECTIONS.users).doc(uid);
  const recipients = Array.from(credits.keys());
  const userRefs = recipients.map((id) =>
    db.collection(COLLECTIONS.users).doc(id),
  );
  const coachRefs = recipients.map((id) =>
    db.collection(COLLECTIONS.coaches).doc(id),
  );
  const earningRefs = recipients.map((id) =>
    db.collection(COLLECTIONS.earnings).doc(`referral-${uid}-${id}`),
  );

  try {
    await db.runTransaction(async (tx) => {
      // Every read must run before any write in a Firestore transaction.
      const snaps = await Promise.all([
        tx.get(inviteeRef),
        ...userRefs.map((r) => tx.get(r)),
        ...coachRefs.map((r) => tx.get(r)),
        ...earningRefs.map((r) => tx.get(r)),
      ]);
      const inviteeSnap = snaps[0];
      const userSnaps = snaps.slice(1, 1 + recipients.length);
      const coachSnaps = snaps.slice(
        1 + recipients.length,
        1 + recipients.length * 2,
      );
      const earningSnaps = snaps.slice(1 + recipients.length * 2);

      if (!inviteeSnap.exists) return;
      const invitee = inviteeSnap.data() as Pick<
        UserDoc,
        "referralPaidOut" | "referredBy"
      >;
      if (!invitee.referredBy || invitee.referralPaidOut) return;

      const now = Date.now();
      let credited = false;

      recipients.forEach((recipientUid, i) => {
        const credit = credits.get(recipientUid);
        if (!credit || credit.amount <= 0) return;
        const { amount, commissionType } = credit;
        if (earningSnaps[i].exists) {
          credited = true;
          return;
        }

        const coachSnap = coachSnaps[i];
        const userSnap = userSnaps[i];
        if (coachSnap.exists) {
          // The recipient is a coach: accrue on their `coaches` doc and mirror
          // onto the member profile so the unified dashboard stays consistent.
          // A referral commission is an earning, so it accrues to the Task
          // Balance (kept distinct from the available balance).
          const coach = coachSnap.data() as Pick<CoachDoc, "taskBalance">;
          tx.update(coachRefs[i], {
            taskBalance: (coach.taskBalance ?? 0) + amount,
            updatedAt: now,
          });
          if (userSnap.exists) {
            const mirror = userSnap.data() as Pick<UserDoc, "taskBalance">;
            tx.update(userRefs[i], {
              taskBalance: (mirror.taskBalance ?? 0) + amount,
              updatedAt: now,
            });
          }
        } else if (userSnap.exists) {
          const referrerDoc = userSnap.data() as Pick<UserDoc, "taskBalance">;
          tx.update(userRefs[i], {
            taskBalance: (referrerDoc.taskBalance ?? 0) + amount,
            updatedAt: now,
          });
        } else {
          return;
        }

        tx.create(earningRefs[i], {
          userId: recipientUid,
          source: "referral",
          amount,
          commissionType,
          referenceId: uid,
          createdAt: now,
        } satisfies Omit<EarningDoc, "id">);
        credited = true;
      });

      if (!credited) return;
      tx.update(inviteeRef, {
        referralPaidOut: true,
        updatedAt: now,
      });
    });
  } catch (e) {
    return;
  }
}

export async function createSessionFromIdTokenAction(idToken: string) {
  if (!idToken || typeof idToken !== "string") {
    return { ok: false, error: "Missing idToken" };
  }
  try {
    await createSessionCookie(idToken);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Invalid token" };
  }
}

export async function logoutAction() {
  clearSessionCookie();
  clearAdminSessionCookie();
  redirect("/login");
}

export async function getCurrentSession() {
  return verifySessionCookie();
}

export async function adminLoginAction(input: {
  email: string;
  password: string;
}) {
  const z = await import("zod");
  const schema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid email or password" };
  }
  const { email, password } = parsed.data;
  const valid = verifyAdminCredentials(email, password);
  if (!valid) {
    return { ok: false, error: "Invalid email or password" };
  }
  setAdminSessionCookie();
  return { ok: true };
}

export async function adminLogoutAction() {
  clearSessionCookie();
  clearAdminSessionCookie();
  redirect("/admin/login");
}

export async function sendVerificationEmailAction(input: {
  idToken?: string;
  uid?: string;
}) {
  const z = await import("zod");
  const schema = z.object({
    idToken: z.string().optional(),
    uid: z.string().optional(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Invalid request" };
  }
  const { idToken } = parsed.data;
  // Prefer the configured production site URL; fall back to the request's
  // forwarded host so preview/staging deployments still get correct links.
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  let origin: string;
  if (siteUrl) {
    origin = siteUrl.replace(/\/$/, "");
  } else {
    const hdr = headers();
    const fwdHost = hdr.get("x-forwarded-host");
    const fwdProto = hdr.get("x-forwarded-proto");
    const host = fwdHost || hdr.get("host") || "localhost:3000";
    const proto = fwdProto || (host.startsWith("localhost") ? "http" : "https");
    origin = `${proto}://${host}`;
  }
  // Opening the Firebase action link applies the one-time code that marks the
  // address verified; `continueUrl` is where the browser is returned once that
  // finishes. Send the user straight to our sign-in page (flagged so it can
  // confirm the verification) so there is no intermediate confirmation screen
  // and the user never lands on Firebase's default host page. The domain must
  // be listed under Firebase Console → Authentication → Settings → Authorized
  // domains.
  const continueUrl = `${origin}/login?verified=1`;
  const auth = getAdminAuth();
  let emailToSend = "";

  try {
    if (idToken) {
      try {
        const decoded = await auth.verifyIdToken(idToken);
        emailToSend = decoded.email ?? "";
      } catch {
        emailToSend = "";
      }
    }
    if (!emailToSend && parsed.data.uid) {
      try {
        const user = await auth.getUser(parsed.data.uid);
        emailToSend = user.email ?? "";
      } catch {
        emailToSend = "";
      }
    }

    if (!emailToSend) {
      return { ok: false, error: "Unable to identify user account" };
    }

    // The account can only be verified through the link emailed to the user.
    // Generate that link with Firebase Auth (opening it applies the one-time
    // code that flips `emailVerified`), then deliver it ourselves via Resend.
    let link: string;
    try {
      link = await auth.generateEmailVerificationLink(emailToSend, {
        url: continueUrl,
        handleCodeInApp: false,
      });
    } catch {
      // A continue URL is rejected with UNAUTHORIZED_DOMAIN when its domain is
      // not allowlisted for the project (Firebase Console → Authentication →
      // Settings → Authorized domains). Fall back to a link WITHOUT a continue
      // URL so the message is still delivered before the domain is added.
      try {
        link = await auth.generateEmailVerificationLink(emailToSend);
      } catch (e: any) {
        const raw = String(e?.errorInfo?.code ?? e?.code ?? e?.message ?? "");
        return {
          ok: false,
          email: emailToSend,
          rateLimited: isVerificationRateLimit(raw),
          error: friendlyVerificationError(raw),
        };
      }
    }

    const built = buildVerificationEmail({ link });
    const sent = await sendMail({
      to: emailToSend,
      subject: built.subject,
      html: built.html,
      text: built.text,
    });
    if (!sent.ok) {
      return {
        ok: false,
        email: emailToSend,
        error: sent.skipped
          ? "Email is not configured on the server. Please contact support."
          : sent.error,
      };
    }
    return { ok: true, email: emailToSend };
  } catch (e: any) {
    return {
      ok: false,
      email: emailToSend,
      error: e?.message ?? "Failed to send verification",
    };
  }
}

/**
 * Send a password-reset email through Resend. The link is minted by Firebase
 * Auth (opening it lets the user set a new password) but delivered by us so the
 * sender/domain and styling stay under our control, matching every other email
 * the platform sends.
 */
export async function sendPasswordResetEmailAction(input: { email: string }) {
  const z = await import("zod");
  const schema = z.object({ email: z.string().email() });
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Enter a valid email" };
  }
  const email = parsed.data.email.trim().toLowerCase();
  const auth = getAdminAuth();

  let link: string;
  try {
    link = await auth.generatePasswordResetLink(email, {
      url: `${SITE_URL}/login`,
      handleCodeInApp: false,
    });
  } catch (e: any) {
    const raw = String(e?.errorInfo?.code ?? e?.code ?? e?.message ?? "");
    if (/user-not-found|USER_NOT_FOUND/i.test(raw)) {
      return { ok: false, error: "No account found with that email." };
    }
    return { ok: false, error: friendlyVerificationError(raw) };
  }

  const built = buildPasswordResetEmail({ link });
  const sent = await sendMail({
    to: email,
    subject: built.subject,
    html: built.html,
    text: built.text,
  });
  if (!sent.ok) {
    return {
      ok: false,
      error: sent.skipped
        ? "Email is not configured on the server. Please contact support."
        : sent.error,
    };
  }
  return { ok: true, email };
}

/** True when a Firebase error indicates the email was requested too often. */
function isVerificationRateLimit(code: string): boolean {
  const key = code.toUpperCase();
  return (
    key.includes("TOO_MANY") ||
    key.includes("TOO-MANY") ||
    key.includes("RATE_LIMIT") ||
    key.includes("RATE-LIMIT")
  );
}

/**
 * Firebase returns raw error codes (e.g. TOO_MANY_ATTEMPTS_TRY_LATER or
 * auth/too-many-requests) that read as gibberish to end users. Translate the
 * common ones into plain language so the verify screen never shows an opaque
 * code.
 */
function friendlyVerificationError(code: string): string {
  if (isVerificationRateLimit(code)) {
    return "A verification email was sent recently. Please check your inbox (and spam folder), then try again in a few minutes.";
  }
  const map: Record<string, string> = {
    EMAIL_NOT_FOUND: "We could not find that email address on this account.",
    "auth/user-not-found":
      "We could not find that email address on this account.",
    USER_DISABLED: "This account has been disabled. Please contact support.",
    "auth/user-disabled":
      "This account has been disabled. Please contact support.",
    QUOTA_EXCEEDED:
      "The daily email limit has been reached. Please try again tomorrow.",
    "auth/quota-exceeded":
      "The daily email limit has been reached. Please try again tomorrow.",
    UNAUTHORIZED_DOMAIN:
      "The verification link domain is not authorized. Please contact support.",
    INVALID_ID_TOKEN:
      "Your session has expired. Please sign in again and retry.",
    "auth/invalid-id-token":
      "Your session has expired. Please sign in again and retry.",
    INVALID_EMAIL: "That email address is not valid.",
    "auth/invalid-email": "That email address is not valid.",
  };
  return map[code] ?? (code || "Failed to send email");
}

export async function createUserDocOnSignupAction(input: {
  uid: string;
  name: string;
  email: string;
  phone: string;
  referralCode?: string;
}) {
  const z = await import("zod");
  const schema = z.object({
    uid: z.string().min(1),
    name: z.string().min(2).max(80),
    email: z.string().email(),
    phone: z.string().min(8).max(20),
    referralCode: z.string().max(16).optional().or(z.literal("")),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid fields" };
  const { uid, name, email, phone, referralCode } = parsed.data;
  const attribution = await resolveReferralAttribution(referralCode, undefined);
  if (!attribution.ok) return { ok: false, error: attribution.error };
  const {
    referredByUid,
    referredByCoachUid,
    referredByType,
    packCodeToConsume,
    coachSignupUid,
  } = attribution;
  // Atomically claim the single-use code so two concurrent sign-ups can never
  // redeem the same code.
  if (packCodeToConsume && !(await reserveReferralCode(packCodeToConsume))) {
    return { ok: false, error: "This referral code has already been used" };
  }
  const existing = await getUser(uid);
  if (existing) {
    if (packCodeToConsume) {
      try {
        await releaseReferralCode(packCodeToConsume);
      } catch {
        // Best-effort release.
      }
    }
    return { ok: true, uid, alreadyExisted: true };
  }
  try {
    const now = Date.now();
    await createUserDoc(uid, {
      name,
      email,
      phone,
      role: "user",
      plan: PLAN_IDS.starter,
      planExpiresAt: null,
      balance: SIGNUP_BALANCE_CREDIT,
      taskBalance: 0,
      apnRate: 0,
      referredBy: referredByUid,
      referralPaidOut: false,
      ...(referredByUid ? { referredByType } : {}),
      ...(referredByCoachUid ? { referredByCoach: referredByCoachUid } : {}),
      bankDetails: null,
      status: "active",
      emailVerified: false,
      welcomeCreditAt: now,
      createdAt: now,
      updatedAt: now,
    });
    if (packCodeToConsume) {
      await setReferralCodeUsedBy(packCodeToConsume, uid);
    }
  } catch (e) {
    if (packCodeToConsume) {
      try {
        await releaseReferralCode(packCodeToConsume);
      } catch {
        // Best-effort release.
      }
    }
    throw e;
  }
  if (coachSignupUid) {
    await incrementCoachReferrals(coachSignupUid);
  }
  return { ok: true, uid };
}

type GoogleSyncResult =
  | { ok: true; existed: false }
  | {
      ok: true;
      existed: true;
      referralCode?: string;
      /** Present when the Google account differs from the stored profile. */
      customToken?: string;
    };

/**
 * Resolve a Google sign-in to an existing profile.
 *
 * A member or coach who signed up with email + password has a Firebase uid
 * that does not match their Google uid (Firebase either creates a separate
 * account or rejects the popup with `account-exists-with-different-credential`).
 * When there is no profile for the Google uid, fall back to matching by email
 * across members and coaches so those users can still sign in with Google.
 */
export async function syncGoogleUserDocAction(input: {
  uid?: string;
  name?: string;
  email: string;
}): Promise<GoogleSyncResult> {
  const z = await import("zod");
  const schema = z.object({
    uid: z.string().min(1).optional(),
    name: z.string().max(80).optional(),
    email: z.string().email(),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success) throw new Error("Invalid fields");
  const { uid, name, email } = parsed.data;
  const emailKey = email.trim().toLowerCase();
  try {
    // 1) The Google account already owns a profile document → normal sign-in.
    if (uid) {
      const existing = await getUser(uid);
      if (existing) {
        const patch: Partial<UserDoc> = {};
        if (name && existing.name !== name.trim()) patch.name = name.trim();
        if (email && existing.email !== email) patch.email = email;
        if (Object.keys(patch).length > 0) {
          await updateUser(uid, patch);
        }
        return {
          ok: true,
          existed: true,
          referralCode: existing.referralCode,
        };
      }
    }

    // 2) The same person may already be registered under a different uid
    //    (they signed up with email + password). Reconcile by email.
    const member = await getUserByEmail(emailKey);
    const coach = member ? null : await getCoachByEmail(emailKey);
    const match = member ?? coach;
    if (!match) {
      // No profile anywhere → the client routes the visitor to registration.
      return { ok: true, existed: false };
    }

    // Google verified this email, so the matched member can be treated as
    // verified. This avoids bouncing them to /verify and releases any pending
    // referral bonus (same effect as verifying manually).
    if (member && !member.emailVerified) {
      await updateUser(member.uid, { emailVerified: true });
      try {
        await getAdminAuth().updateUser(member.uid, { emailVerified: true });
      } catch {
        // non-fatal
      }
      await applyReferralBonusForVerifiedUser(member.uid);
      await processReferralLevelUps(member.uid);
    }

    // Mint a session token for the existing account so the client signs in as
    // *that* account instead of the newly created Google-only one.
    const customToken = await getAdminAuth().createCustomToken(match.uid);
    return {
      ok: true,
      existed: true,
      referralCode: match.referralCode,
      customToken,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Google sync failed";
    throw new Error(msg);
  }
}
