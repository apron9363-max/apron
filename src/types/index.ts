export type Role = "user" | "admin" | "vip";
export type UserStatus = "active" | "banned" | "pending";
export type CoachStatus = "active" | "suspended";
export type TaskType = "quiz" | "video" | "survey";
export type WithdrawalStatus = "pending" | "paid" | "rejected";
export type DepositStatus = "pending" | "approved" | "rejected";
export type EarningSource = "task" | "referral" | "claim" | "quiz";

/**
 * Which referral commission tier an earning belongs to.
 * - `direct`: the coach's own code was used to register the user.
 * - `indirect`: the referral-link owner's (member) bonus for an indirect code.
 * - `coach-override`: the small override paid to the coach who supplied an
 *   indirect code, alongside the link owner's bonus.
 * - `level-bonus`: one-time bonus credited when a member reaches a new referral
 *   level (their downline matrix is filled one level deeper).
 * - `level-commission`: a percentage of a downline member's plan purchase, paid
 *   to an upline whose referral level covers that depth.
 */
export type CommissionType =
  | "direct"
  | "indirect"
  | "coach-override"
  | "level-bonus"
  | "level-commission";

/** Aggregated referral commission totals per tier for a single account. */
export interface ReferralCommissionTotals {
  direct: number;
  indirect: number;
  coachOverride: number;
  /** One-time referral-level entry bonuses earned. */
  levelBonus: number;
  /** Commissions earned from downline plan purchases. */
  levelCommission: number;
}

/**
 * One rung of the referral level ladder. A member's level is derived from their
 * downline matrix (see `REFERRAL_MATRIX_WIDTH`); reaching level N grants the
 * configuration below.
 */
export interface ReferralLevelConfig {
  /** 1-based level number. */
  level: number;
  /** One-time SBC bonus credited on reaching this level. */
  entryBonus: number;
  /** Fraction of a downline member's plan price paid at this depth (0..1). */
  purchasePct: number;
  /** Plan id granted on reaching this level (upgrade only, never a downgrade). */
  planUpgrade?: string;
}

/** A member's referral level plus progress toward the next rung. */
export interface ReferralLevelProgress {
  /** Current level (0 = none yet). */
  level: number;
  /** Maximum level a member can reach. */
  maxLevel: number;
  /** Direct referrals of any status (depth 1). */
  directCount: number;
  /** Direct referrals that hold an active paid plan (matrix-qualifying). */
  qualifiedDirects: number;
  /**
   * Qualified direct referrals that already reached `level` — these are the
   * ones that count toward the next rung.
   */
  progressHave: number;
  /** Matrix width (`REFERRAL_MATRIX_WIDTH`), i.e. qualified directs needed. */
  width: number;
  /** Configuration for the next level, or null when already at the cap. */
  next: ReferralLevelConfig | null;
}


export type PlanId = "starter" | "silver" | "gold" | "diamond";
export type SubmissionStatus =
  | "submitted"
  | "verified"
  | "completed"
  | "failed"
  | "rejected";

export type MCQuestion = {
  type?: "mc";
  question: string;
  options: string[];
  answerIndex: number;
};
export type TFQuestion = {
  type: "tf";
  question: string;
  options?: ["True", "False"];
  answerIndex: 0 | 1;
};
export type MatchQuestion = {
  type: "match";
  question: string;
  leftPairs: string[];
  rightPairs: string[];
  correctMapping: number[];
};
export type TaskQuestion = MCQuestion | TFQuestion | MatchQuestion;

export interface BankDetails {
  bankName: string;
  accountNumber: string;
  accountName: string;
}

export interface VerifiedBankAccount extends BankDetails {
  id: string;
  nickname?: string;
  verified: boolean;
  verifiedAt?: number;
  addedAt: number;
  isDefault?: boolean;
}

export interface BalanceSnapshot {
  at: number;
  balance: number;
  effectiveRate?: number;
}

export interface QuickLink {
  id: string;
  href: string;
  label: string;
  iconName: string;
  custom?: boolean;
  order: number;
}

export interface UserDoc {
  uid: string;
  name: string;
  email: string;
  /** Login handle chosen at registration. Unique across users and coaches. */
  username?: string;
  phone: string;
  /** Country selected at onboarding; drives the dashboard currency. */
  country?: string;
  role: Role;
  plan: PlanId;
  planExpiresAt: number | null;
  balance: number;
  taskBalance: number;
  apnRate: number;
  /**
   * Referral code assigned by an admin. No longer generated automatically at
   * signup, so it can be missing until an admin creates one.
   */
  referralCode?: string;
  referredBy: string | null;
  referralPaidOut: boolean;
  /**
   * Plan the member selected at registration, pending admin payment/activation.
   * Their active `plan` and `apnRate` stay on the free starter tier until an
   * admin confirms the upgrade.
   */
  requestedPlan?: PlanId | string;
  bankDetails: BankDetails | null;
  bankAccounts?: VerifiedBankAccount[];
  status: UserStatus;
  emailVerified: boolean;
  createdAt: number;
  updatedAt: number;
  lastHourlyClaimAt?: number;
  balanceHistory?: BalanceSnapshot[];
  quickLinks?: QuickLink[];
  referralClicks?: number;
  referralSignups?: number;
  referralsCount?: number;
  /**
   * Current referral level from the downline matrix (0 = none yet). Computed
   * and cached whenever a downline sign-up could change it.
   */
  referralLevel?: number;
  /**
   * Highest level whose one-time entry bonus has been paid. Guards against
   * paying the same level bonus twice.
   */
  referralLevelBonusPaid?: number;
  referralLevelUpdatedAt?: number;
  /**
   * How this member was referred, set at registration from the code they used.
   * "indirect" earns the referrer a reduced level-2 commission.
   */
  referredByType?: ReferralCodeType;
  /**
   * For indirect referrals: the coach who supplied the indirect code. The link
   * owner (`referredBy`) earns the main bonus and this coach earns a small
   * override commission.
   */
  referredByCoach?: string | null;
  /**
   * True for the mirror profile document created for a coach so they share the
   * same dashboard, wallet, and task features as regular members.
   */
  isCoach?: boolean;
  /**
   * Timestamp of the one-time welcome balance credit granted to a member. Its
   * presence keeps the signup/migration grant idempotent so a member is never
   * credited twice.
   */
  welcomeCreditAt?: number;
}

export interface CoachDoc {
  uid: string;
  name: string;
  email: string;
  /** Login handle assigned by the admin. Unique across users and coaches. */
  username?: string;
  phone: string;
  /** Country captured when the admin registers the coach; drives currency. */
  country?: string;
  referralCode: string;
  status: CoachStatus;
  /** Admin uid that registered this coach. */
  createdBy: string;
  referralsCount: number;
  /** Referral commission accrued from referred users (SBC). */
  balance?: number;
  taskBalance?: number;
  createdAt: number;
  updatedAt: number;
}

/** Result of attempting to email a newly created coach their credentials. */
export interface CoachEmailResult {
  sent: boolean;
  skipped?: boolean;
  error?: string;
}

/** Referral codes come in two flavours: direct (level-1) and indirect (level-2). */
export type ReferralCodeType = "direct" | "indirect";

export type ReferralRequestStatus = "pending" | "paid" | "sent" | "rejected";

/**
 * A single-use referral code a coach owns (issued from a purchased pack). The
 * document id is the code itself, so redeeming a code is a cheap doc lookup.
 */
export interface ReferralCodeDoc {
  id: string;
  code: string;
  /** Coach who owns and shares this code. */
  ownerUid: string;
  ownerName: string;
  type: ReferralCodeType;
  /** Request that produced this code, when it came from a coach code pack. */
  requestId?: string;
  /** Member uid who redeemed the code at registration. */
  usedBy?: string;
  usedAt?: number;
  status: "active" | "used";
  createdAt: number;
}

/** A coach's request to buy a pack of referral codes, actioned by an admin. */
export interface ReferralRequestDoc {
  id: string;
  coachUid: string;
  coachName: string;
  coachEmail: string;
  packageId: string;
  packageLabel: string;
  /** Price (NGN) the coach pays by bank transfer for the pack. */
  priceNgn: number;
  codeCount: number;
  type: ReferralCodeType;
  status: ReferralRequestStatus;
  note?: string;
  /** Set when an admin confirms the manual payment has been received. */
  paymentConfirmedBy?: string;
  paymentConfirmedAt?: number;
  /** Set when the codes are generated and delivered to the coach. */
  sentBy?: string;
  sentAt?: number;
  /** Codes generated when the request is fulfilled. */
  codes?: string[];
  rejectReason?: string;
  createdAt: number;
  updatedAt: number;
}

export interface TaskDoc {
  id: string;
  title: string;
  type: TaskType;
  reward: number;
  description?: string;
  questions?: TaskQuestion[];
  externalUrl?: string;
  url?: string;
  minDurationSec?: number;
  proofKey?: string;
  maxDailyClaims?: number;
  expiresAt?: number;
  plan?: PlanId | string;
  metadata?: Record<string, unknown>;
  active: boolean;
  createdAt: number;
}

export interface SubmissionDoc {
  id: string;
  userId: string;
  taskId: string;
  reward: number;
  status: SubmissionStatus;
  proof?: string;
  durationSec?: number;
  createdAt: number;
}

export interface WithdrawalDoc {
  id: string;
  userId: string;
  amount: number;
  fee: number;
  netAmount: number;
  bankDetails: BankDetails;
  bankAccountId?: string;
  platformFee?: number;
  processingFee?: number;
  status: WithdrawalStatus;
  rejectReason?: string;
  note?: string;
  transactionId?: string;
  /** Amount deducted from taskBalance when the request was made (for exact refunds). */
  fromTaskBalance?: number;
  /** Amount deducted from the available balance when the request was made. */
  fromBalance?: number;
  createdAt: number;
  processedAt?: number;
}

export interface DepositDoc {
  id: string;
  userId: string;
  /** Fixed package identifier the user purchased. */
  packageId: string;
  /** Amount paid in NGN (bank transfer). */
  amountNgn: number;
  /** SherryBlossom Coin (SBC) to credit on approval. */
  coins: number;
  status: DepositStatus;
  /** Transfer reference / narration supplied by the user. */
  reference: string;
  /** Optional proof note (e.g. sender name, screenshot link). */
  proof?: string;
  rejectReason?: string;
  note?: string;
  createdAt: number;
  processedAt?: number;
}

export type NotificationKind = "deposit" | "withdrawal" | "system";

export interface NotificationDoc {
  id: string;
  userId: string;
  title: string;
  body: string;
  kind: NotificationKind;
  read: boolean;
  createdAt: number;
}

export interface PlanDoc {
  id: PlanId | string;
  name: string;
  price: number;
  hourlyRate: number;
  features: string[];
  active: boolean;
  durationDays?: number;
  description?: string;
  createdAt?: number;
  updatedAt?: number;
  updatedBy?: string;
  version?: number;
}

export interface PlanVersionLog {
  id: string;
  planId: string;
  version: number;
  changedBy: string;
  changedAt: number;
  diff: Record<string, { before: unknown; after: unknown }>;
  snapshot: PlanDoc;
  note?: string;
}

export type AdminAuditAction =
  | "user.update_balance"
  | "user.set_status"
  | "user.set_role"
  | "user.delete"
  | "user.generate_referral_code"
  | "user.activate_plan"
  | "withdrawal.approve"
  | "withdrawal.reject"
  | "deposit.approve"
  | "deposit.reject"
  | "plan.create"
  | "plan.update"
  | "plan.delete"
  | "settings.update"
  | "admin_task.create"
  | "admin_task.update"
  | "admin_task.delete"
  | "admin_task.assign"
  | "coach.create"
  | "coach.set_status"
  | "coach.update_balance"
  | "coach.generate_referral_code"
  | "coach.referral_confirm_payment"
  | "coach.referral_send_codes"
  | "coach.referral_reject"
  | "coach.delete";

export interface AdminAuditLog {
  id: string;
  actorUid: string;
  actorName: string;
  action: AdminAuditAction;
  targetKind: "user" | "withdrawal" | "deposit" | "plan" | "settings" | "admin_task" | "coach";
  targetId: string;
  timestamp: number;
  payload?: Record<string, unknown>;
  note?: string;
  ip?: string;
  ua?: string;
}

export interface BalanceEditLog {
  id: string;
  targetUid: string;
  actorUid: string;
  actorName: string;
  delta: number;
  oldBalance: number;
  newBalance: number;
  oldTaskBalance: number;
  newTaskBalance: number;
  reason: string;
  timestamp: number;
}

export type AdminTaskStatus = "pending" | "in_progress" | "completed" | "cancelled";
export type AdminTaskPriority = "low" | "medium" | "high" | "critical";
export type AdminTaskCategory =
  | "operations"
  | "finance"
  | "support"
  | "product"
  | "compliance"
  | "marketing"
  | "other";

export interface AdminTaskHistoryEntry {
  at: number;
  by: string;
  byName: string;
  change: Record<string, { before: unknown; after: unknown }>;
  comment?: string;
  timestamp?: number;
  action?: string;
  actorUid?: string;
  actorName?: string;
  changes?: Record<string, { before: unknown; after: unknown }>;
}

export interface AdminOpsTask {
  id: string;
  title: string;
  description?: string;
  category: AdminTaskCategory;
  priority: AdminTaskPriority;
  status: AdminTaskStatus;
  assigneeUid?: string;
  assigneeName?: string;
  createdBy: string;
  createdByName: string;
  deadlineAt?: number;
  reminderAt?: number;
  overdueNotified?: boolean;
  createdAt: number;
  updatedAt: number;
  completedAt?: number;
  history: AdminTaskHistoryEntry[];
}

export interface SettingsDoc {
  id: "platform";
  referralBonus: number;
  withdrawalFeePct: number;
  withdrawalProcessingFeePct?: number;
  minWithdrawal: number;
  maxWithdrawal?: number;
  duplicateWithdrawalWindowMs?: number;
  maxBankAccounts?: number;
  hourlyInactivityDays: number;
  globalAccrualCapAPN: number;
  /** Platform bank account users transfer to when buying coins. */
  depositBankName?: string;
  depositBankAccountNumber?: string;
  depositBankAccountName?: string;
  /** Admin-managed fixed coin packages. Falls back to defaults when empty. */
  depositPackages?: Array<{ id: string; label: string; priceNgn: number; coins: number }>;
  /** SBC credited to the referrer for a level-2 (indirect) referral. */
  indirectReferralBonus?: number;
  /**
   * Small SBC override credited to the coach who supplied an indirect code,
   * alongside the link owner's `indirectReferralBonus`.
   */
  coachIndirectBonus?: number;
  /**
   * Referral level ladder (bonus / purchase % / plan upgrade per level).
   * Falls back to `DEFAULT_REFERRAL_LEVELS` when empty.
   */
  referralLevels?: ReferralLevelConfig[];
  /** Maximum referral level a member can reach. Defaults to 10. */
  referralMaxLevel?: number;
  /** Admin-managed referral code packs coaches can buy. Falls back to defaults. */
  referralCodePackages?: Array<{
    id: string;
    label: string;
    priceNgn: number;
    codeCount: number;
  }>;
  updatedAt?: number;
  updatedBy?: string;
}

export interface EarningDoc {
  id: string;
  userId: string;
  source: EarningSource;
  amount: number;
  referenceId?: string;
  txId?: string;
  createdAt: number;
  /**
   * Present on `source: "referral"` earnings so the dashboard can split direct
   * and indirect commission earnings.
   */
  commissionType?: CommissionType;
}

export type TxLogEvent =
  | "hourly_claim_success"
  | "hourly_claim_skip"
  | "worker_run";

export interface TxLogDoc {
  id: string;
  event: TxLogEvent;
  userId?: string;
  payload?: Record<string, unknown>;
  at: number;
}
