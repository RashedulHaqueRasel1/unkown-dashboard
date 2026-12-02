import type { Actor } from "@/types/audit";

/**
 * Investors and identity checks for admins
 * (docs/admin/backend-docs/05-investors-kyc.md, flows F11, F15, F15a).
 */

export type InvestorStatus = "active" | "frozen" | "closed";
export type KycStatus = "not_started" | "pending" | "approved" | "rejected";
export type RedoStep = "personal" | "address" | "document" | "selfie";
export type DocumentType = "passport" | "national_id" | "driving_licence";

/** A warning for admins, e.g. the same passport on another account. */
export type InvestorFlag = { code: string; message: string };

/** A67. Phone and email come masked: `+880 17•• •••678`. */
export type InvestorRow = {
  id: string;
  fullName: string;
  username: string | null;
  phoneMasked: string | null;
  emailMasked: string | null;
  country: string | null;
  status: InvestorStatus;
  kycStatus: KycStatus;
  currency: string;
  totalCents: number;
  joinedAt: string;
  lastSeenAt: string | null;
};

export type Address = { line1: string; line2: string | null; city: string; postcode: string; country: string };

/** The investor's own `GET /wallet/summary`, so admins see what the investor sees. */
export type WalletSummary = {
  currency: string;
  totalCents: number;
  availableCents: number;
  lockedLowRiskCents: number;
  inHighRiskCents: number;
  pendingCents: number;
  unwithdrawnProfitCents: number;
  nextUnlockAt: string | null;
  nextPayoutAt: string | null;
};

/** The investor's own `GET /portfolio/summary`. */
export type PortfolioSummary = { currency: string; investedNowCents: number; currentValueCents: number; allTimeProfitCents: number };

/** A68. Opening it is audited (`investor.view`): phone, email and address come in full. */
export type InvestorAdmin = InvestorRow & {
  phone: string | null;
  email: string | null;
  address: Address | null;
  dateOfBirth: string | null;
  twoFactorEnabled: boolean;
  wallet: WalletSummary;
  portfolio: PortfolioSummary;
  frozen: { at: string; by: Actor | null; reason: string } | null;
  flags: InvestorFlag[];
  counts: { investments: number; deposits: number; withdrawals: number; openActAsSessions: number };
};

/** A69. Only what changed is sent. */
export type InvestorChanges = { fullName?: string; email?: string; phone?: string; country?: string };

/** A73: the investor's signed-in devices (investor endpoint 56). Act-as sessions aren't listed. */
export type Device = { id: string; name: string; location: string | null; lastActiveAt: string; current: boolean };

/** A74. Admins only; investors never see notes. */
export type Note = { id: string; body: string; by: Actor; at: string };

/** A75. Oldest first. Over 20 hours waiting shows red. */
export type KycQueueItem = {
  investorId: string;
  fullName: string;
  country: string | null;
  documentType: DocumentType | null;
  submittedAt: string;
  waitingHours: number;
  flags: InvestorFlag[];
};

/** A 5-minute link to one photo, shown but never offered as a download. */
export type KycImage = { url: string; expiresAt: string };

export type KycDecision = { status: KycStatus; reason: string | null; by: Actor | null; at: string };

/** A76: the investor's KycState plus what an admin needs to decide. */
export type KycReview = {
  status: KycStatus;
  rejection: { reason: string; redoStep: RedoStep } | null;
  personal: { fullName: string; dateOfBirth: string; nationality: string } | null;
  address: Address | null;
  document: { type: DocumentType; uploadedAt: string } | null;
  selfie: { uploadedAt: string } | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  images: { documentFront: KycImage | null; documentBack: KycImage | null; selfie: KycImage | null };
  documentNumber: string | null;
  ageYears: number | null;
  returnProductSlug: string | null;
  flags: InvestorFlag[];
  history: KycDecision[];
};

/** `GET /admin/kyc/reject-reasons`: written for the investor, with the step they redo. */
export type RejectReason = { code: string; message: string; redoStep: RedoStep };

/** A78: a listed reason, or the admin's own words with the step to redo. */
export type KycRejection = { reasonCode: string | null; reason: string | null; redoStep: RedoStep | null };

/** A80: a one-time link to the investor app, good for 60 seconds. */
export type ActAsLink = { sessionId: string; url: string; expiresAt: string; othersActing: { name: string; since: string }[] };

/** A82. An open act-as session. */
export type ActAsSession = { sessionId: string; investorId: string; admin: Actor; startedAt: string; endsAt: string };

/** A93. Only `availableCents` changes; the reason is for admins only. */
export type Adjustment = { id: string; investorId: string; amountCents: number; transactionId: string; reason: string; by: Actor | null; at: string };
