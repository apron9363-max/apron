import type { ReferralLevelConfig } from "@/types";

export const COLLECTIONS = {
  users: "users",
  tasks: "tasks",
  submissions: "submissions",
  withdrawals: "withdrawals",
  plans: "plans",
  earnings: "earnings",
  settings: "settings",
  tx_logs: "tx_logs",
  admin_audit_logs: "admin_audit_logs",
  balance_edit_logs: "balance_edit_logs",
  plan_version_logs: "plan_version_logs",
  admin_ops_tasks: "admin_ops_tasks",
  coaches: "coaches",
  deposits: "deposits",
  notifications: "notifications",
  referral_codes: "referral_codes",
  referral_requests: "referral_requests",
} as const;

/** Direct referral commission, paid to the referrer (user or coach). */
export const DEFAULT_REFERRAL_BONUS = Number(
  process.env.DEFAULT_REFERRAL_BONUS ?? 7100,
);

/**
 * Indirect level-1 commission, credited to the member whose referral link
 * brought in the new user (via an indirect code).
 */
export const DEFAULT_INDIRECT_REFERRAL_BONUS = Number(
  process.env.DEFAULT_INDIRECT_REFERRAL_BONUS ?? 200,
);

/**
 * Indirect level-2 commission, credited to the coach who supplied the indirect
 * referral code. Kept lower than the level-1 bonus the link owner earns.
 */
export const DEFAULT_COACH_INDIRECT_BONUS = Number(
  process.env.DEFAULT_COACH_INDIRECT_BONUS ?? 100,
);

/**
 * Referral matrix configuration. A member's referral LEVEL is derived from
 * their downline tree:
 *
 *   level(u) = directReferrals(u) >= WIDTH
 *                ? 1 + min(level(child) for child in directReferrals(u))
 *                : 0
 *
 * i.e. you reach Level N once your downline tree is at least WIDTH wide for N
 * levels ("at least 3 each", extending to 3×3×3…). Width is fixed at 3.
 */
export const REFERRAL_MATRIX_WIDTH = 3;

/** Hard cap on referral levels, and the default `settings.referralMaxLevel`. */
export const REFERRAL_MAX_LEVEL_DEFAULT = 10;

/**
 * Default referral level ladder. `purchasePct` is the share of a downline
 * member's plan price paid to an upline whose level covers that depth. Admin
 * editable in Settings (`settings.referralLevels`).
 *
 * Rebalanced toward real product activity: a referral only counts toward a
 * member's level once they hold an active paid plan (see `hasActivePaidPlan`),
 * so the one-time `entryBonus` values are intentionally modest while the
 * recurring `purchasePct` commissions carry the bulk of the reward.
 */
export const DEFAULT_REFERRAL_LEVELS: readonly ReferralLevelConfig[] = [
  { level: 1, entryBonus: 200, purchasePct: 0.06, planUpgrade: "silver" },
  { level: 2, entryBonus: 500, purchasePct: 0.05, planUpgrade: "gold" },
  { level: 3, entryBonus: 1_200, purchasePct: 0.04 },
  { level: 4, entryBonus: 2_500, purchasePct: 0.03 },
  { level: 5, entryBonus: 5_000, purchasePct: 0.025 },
  { level: 6, entryBonus: 10_000, purchasePct: 0.02 },
  { level: 7, entryBonus: 20_000, purchasePct: 0.017 },
  { level: 8, entryBonus: 40_000, purchasePct: 0.014 },
  { level: 9, entryBonus: 70_000, purchasePct: 0.012 },
  { level: 10, entryBonus: 120_000, purchasePct: 0.01 },
];

/** Resolve the active level ladder, clamped to `maxLevel`, sorted by level. */
export function resolveReferralLevels(
  list?: ReferralLevelConfig[] | null,
  maxLevel = REFERRAL_MAX_LEVEL_DEFAULT,
): ReferralLevelConfig[] {
  const source =
    Array.isArray(list) && list.length > 0 ? list : DEFAULT_REFERRAL_LEVELS;
  return source
    .filter((l) => l && Number.isFinite(l.level) && l.level >= 1)
    .slice()
    .sort((a, b) => a.level - b.level)
    .filter((l) => l.level <= maxLevel);
}

/** Plan strength ranking so a level-up never downgrades a member's plan. */
export const PLAN_RANK: Record<string, number> = {
  starter: 0,
  silver: 1,
  gold: 2,
  diamond: 3,
};

export function planRank(id?: string | null): number {
  return id ? PLAN_RANK[id] ?? 0 : 0;
}

/**
 * One-time welcome credit added to a new member's Available Balance at signup.
 * Existing members were granted the same amount by the one-off
 * `scripts/grant-welcome-credit.ts` migration.
 */
export const SIGNUP_BALANCE_CREDIT = Number(
  process.env.SIGNUP_BALANCE_CREDIT ?? 8000,
);

export const WITHDRAWAL_FEE_PCT = Number(
  process.env.WITHDRAWAL_FEE_PCT ?? 0.05,
);

export const WITHDRAWAL_PROCESSING_FEE_PCT = Number(
  process.env.WITHDRAWAL_PROCESSING_FEE_PCT ?? 0,
);

export const MIN_WITHDRAWAL = Number(process.env.MIN_WITHDRAWAL ?? 1000);
export const MAX_WITHDRAWAL = Number(process.env.MAX_WITHDRAWAL ?? 1_000_000);

export const DUPLICATE_WITHDRAWAL_WINDOW_MS = 60 * 1000;
export const MAX_BANK_ACCOUNTS = 5;

export const SESSION_DURATION_SECONDS = Number(
  process.env.SESSION_DURATION_SECONDS ?? 604_800,
);

export const SESSION_COOKIE_NAME = "session";
export const ADMIN_SESSION_COOKIE_NAME = "admin_session";

/**
 * Cookie holding the signed-in member/coach's chosen display currency (as a
 * country name from `COUNTRY_CURRENCY`). Read server-side by pages and mirrored
 * client-side by the navbar selector. Absent → USD default.
 */
export const DISPLAY_COUNTRY_COOKIE = "sb_display_country";

/**
 * Users, coaches and admins are signed out automatically after this much
 * inactivity (no mouse, keyboard, touch or scroll activity). Defaults to
 * 10 minutes.
 */
export const IDLE_LOGOUT_MS = 10 * 60 * 1000;

export const COIN_NAME = "SherryBlossom Coin";
export const COIN_SYMBOL = "SBC";

export type DepositPackage = {
  id: string;
  label: string;
  /** Price the user pays by bank transfer, in NGN. */
  priceNgn: number;
  /** SherryBlossom Coin (SBC) credited on approval (1 SBC = ₦1). */
  coins: number;
};

/** Fixed coin packages users can buy. */
export const DEPOSIT_PACKAGES: readonly DepositPackage[] = [
  { id: "sbc-1000", label: "Starter", priceNgn: 1000, coins: 1000 },
  { id: "sbc-5000", label: "Bronze", priceNgn: 5000, coins: 5000 },
  { id: "sbc-10000", label: "Silver", priceNgn: 10000, coins: 10000 },
  { id: "sbc-20000", label: "Gold", priceNgn: 20000, coins: 20000 },
] as const;

export function findDepositPackage(id: string): DepositPackage | undefined {
  return DEPOSIT_PACKAGES.find((p) => p.id === id);
}

/** Resolve the active packages: admin-managed list when present, else defaults. */
export function resolveDepositPackages(
  list?: DepositPackage[] | null,
): DepositPackage[] {
  return Array.isArray(list) && list.length > 0 ? list : [...DEPOSIT_PACKAGES];
}

export type ReferralCodePackage = {
  id: string;
  label: string;
  /** Price the coach pays by bank transfer, in NGN. */
  priceNgn: number;
  /** Number of single-use referral codes included in the pack. */
  codeCount: number;
};

/** Default referral code packs coaches can buy (e.g. 10 codes for ₦50,000). */
export const REFERRAL_CODE_PACKAGES: readonly ReferralCodePackage[] = [
  { id: "ref-10", label: "10 referral codes", priceNgn: 50_000, codeCount: 10 },
] as const;

/** Resolve the active packs: admin-managed list when present, else defaults. */
export function resolveReferralCodePackages(
  list?: ReferralCodePackage[] | null,
): ReferralCodePackage[] {
  return Array.isArray(list) && list.length > 0
    ? list
    : [...REFERRAL_CODE_PACKAGES];
}

export function findReferralCodePackage(
  id: string,
  list?: ReferralCodePackage[] | null,
): ReferralCodePackage | undefined {
  return resolveReferralCodePackages(list).find((p) => p.id === id);
}

export const PLAN_IDS = {
  starter: "starter",
  silver: "silver",
  gold: "gold",
  diamond: "diamond",
} as const;

/**
 * Plans reserved for coaches. They are never offered on the public signup or
 * the in-app upgrade lists — coaches are onboarded by an admin.
 */
export const COACH_ONLY_PLAN_IDS: readonly string[] = [PLAN_IDS.diamond];

export function isCoachOnlyPlan(planId: string): boolean {
  return COACH_ONLY_PLAN_IDS.includes(planId);
}

/**
 * Whether a member holds an active paid plan. The referral matrix uses this so
 * a downline member only counts toward an upline's level once they have bought
 * a plan — rewards follow real product activity, not bare sign-ups. The free
 * starter tier and coach-only plans (diamond) do not qualify.
 */
export function hasActivePaidPlan(
  plan?: string | null,
  planExpiresAt?: number | null,
): boolean {
  if (!plan || plan === PLAN_IDS.starter) return false;
  if (isCoachOnlyPlan(plan)) return false;
  if (planExpiresAt != null && planExpiresAt <= Date.now()) return false;
  return true;
}

/**
 * The only plan offered on the public signup page. Every other plan is either
 * an in-app upgrade or (for coaches) assigned by an admin.
 */
export const REGISTRATION_PLAN_IDS: readonly string[] = [PLAN_IDS.starter];

export function isRegistrationPlan(planId: string): boolean {
  return REGISTRATION_PLAN_IDS.includes(planId);
}

/**
 * Country → local currency mapping. The registerable countries MUST match
 * `REGISTER_COUNTRIES` in `lib/validations/schemas.ts` so the country selected
 * at onboarding maps to a currency. `dialCode` mirrors the registration list and
 * is used to resolve a country for accounts created before `country` was
 * persisted. `United States` is not registerable: it is the USD fallback shown
 * when a stored country is missing or unrecognised.
 */
export const COUNTRY_CURRENCY: Record<
  string,
  { code: string; locale: string; dialCode: string; decimals: number }
> = {
  Nigeria: { code: "NGN", locale: "en-NG", dialCode: "+234", decimals: 0 },
  Uganda: { code: "UGX", locale: "en-UG", dialCode: "+256", decimals: 0 },
  Ghana: { code: "GHS", locale: "en-GH", dialCode: "+233", decimals: 2 },
  Kenya: { code: "KES", locale: "en-KE", dialCode: "+254", decimals: 2 },
  "Burkina Faso": { code: "XOF", locale: "fr-BF", dialCode: "+226", decimals: 0 },
  "South Africa": { code: "ZAR", locale: "en-ZA", dialCode: "+27", decimals: 2 },
  Malawi: { code: "MWK", locale: "en-MW", dialCode: "+265", decimals: 2 },
  "United States": { code: "USD", locale: "en-US", dialCode: "+1", decimals: 2 },
};

export const DEFAULT_COUNTRY = "United States";

/**
 * Fixed FX rates: local currency units per 1 USD. Static by design (no network
 * dependency) — update these constants when the rates change.
 */
export const LOCAL_PER_USD: Record<string, number> = {
  USD: 1,
  NGN: 1500,
  UGX: 3800,
  GHS: 15.5,
  KES: 130,
  XOF: 600,
  ZAR: 18.5,
  MWK: 1740,
};

/**
 * Platform peg kept from the legacy display: 1 SherryBlossom Coin (SBC) is
 * shown as ₦1 (NGN). All USD/local conversions derive from this single peg.
 */
export const APN_TO_NGN = 1;

const FALLBACK_SITE_URL = "https://sherryblossom.com";

/**
 * Resolve the public base URL used to build shareable links (referrals, email
 * verification). A localhost value is only meaningful for local development;
 * in a production build it must never be used, so it falls back to the
 * production domain. This guards against `.env.local` (which has higher
 * precedence than `.env.production`) or a dashboard env var leaking
 * `http://localhost:3000` into shared referral links.
 */
function resolveSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  const pointsToLocalhost =
    !!configured && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(configured);
  if (configured && !(process.env.NODE_ENV === "production" && pointsToLocalhost)) {
    return configured;
  }
  return FALLBACK_SITE_URL;
}

export const SITE_URL = resolveSiteUrl();

/**
 * Build a referral registration link. The referrer is identified by their
 * display name only (`ref_name`) so the registration page can show who invited
 * the new user. Referral codes are admin-issued and never appear in the URL.
 */
export function buildReferralLink(name?: string | null): string {
  const trimmed = name?.trim();
  if (!trimmed) return `${SITE_URL}/register`;
  const params = new URLSearchParams({ ref_name: trimmed });
  return `${SITE_URL}/register?${params.toString()}`;
}
