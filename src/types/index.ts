export type Role = "user" | "admin" | "vip";
export type UserStatus = "active" | "banned" | "pending";
export type CoachStatus = "active" | "suspended";
export type TaskType = "quiz" | "video" | "survey";
export type WithdrawalStatus = "pending" | "paid" | "rejected";
export type DepositStatus = "pending" | "approved" | "rejected";
export type EarningSource = "task" | "referral" | "claim" | "quiz";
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
   * True for the mirror profile document created for a coach so they share the
   * same dashboard, wallet, and task features as regular members.
   */
  isCoach?: boolean;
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
