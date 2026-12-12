import { array, boolean, either, integer, isoDate, isoDateTime, map, nullable, object, oneOf, string, withDefault, type Decoder } from "@/lib/api/decode";
import { actor } from "@/lib/api/schemas/audit";
import type {
  ActAsLink,
  ActAsSession,
  Address,
  Adjustment,
  Device,
  InvestorAdmin,
  InvestorFlag,
  InvestorRow,
  KycImage,
  KycQueueItem,
  KycReview,
  Note,
  PortfolioSummary,
  RejectReason,
  WalletSummary,
} from "@/types/investors";

/** Decoders for docs/admin/backend-docs/05-investors-kyc.md. */

const investorStatus = oneOf(["active", "frozen", "closed"] as const);
// The investor docs: an unknown KYC status reads as "pending", an unknown step as "document".
const kycStatus = oneOf(["not_started", "pending", "approved", "rejected"] as const, "pending");
const redoStep = oneOf(["personal", "address", "document", "selfie"] as const, "document");
const documentType = oneOf(["passport", "national_id", "driving_licence"] as const, "passport");

const flag: Decoder<InvestorFlag> = object({ code: string, message: string });
const flags = withDefault(array(flag, { skipInvalid: true }), [] as InvestorFlag[]);

const rowShape = {
  id: string,
  fullName: string,
  username: withDefault(nullable(string), null),
  phoneMasked: withDefault(nullable(string), null),
  emailMasked: withDefault(nullable(string), null),
  country: withDefault(nullable(string), null),
  status: investorStatus,
  kycStatus,
  currency: withDefault(string, "USD"),
  totalCents: integer,
  joinedAt: isoDateTime,
  lastSeenAt: withDefault(nullable(isoDateTime), null),
};

export const investorRow: Decoder<InvestorRow> = object(rowShape);

export const address: Decoder<Address> = object({ line1: string, line2: nullable(string), city: string, postcode: string, country: string });

/** Every field required, as in the investor app: a guessed balance is worse than an error. */
export const walletSummary: Decoder<WalletSummary> = object({
  currency: string,
  totalCents: integer,
  availableCents: integer,
  lockedLowRiskCents: integer,
  inHighRiskCents: integer,
  pendingCents: integer,
  unwithdrawnProfitCents: integer,
  nextUnlockAt: nullable(isoDateTime),
  nextPayoutAt: nullable(isoDateTime),
});

export const portfolioSummary: Decoder<PortfolioSummary> = object({ currency: string, investedNowCents: integer, currentValueCents: integer, allTimeProfitCents: integer });

export const investorAdmin: Decoder<InvestorAdmin> = object({
  ...rowShape,
  phone: nullable(string),
  email: nullable(string),
  address: nullable(address),
  dateOfBirth: nullable(isoDate),
  twoFactorEnabled: boolean,
  wallet: walletSummary,
  portfolio: portfolioSummary,
  frozen: nullable(object({ at: isoDateTime, by: withDefault(nullable(actor), null), reason: string })),
  flags,
  counts: withDefault(
    object({ investments: integer, deposits: integer, withdrawals: integer, openActAsSessions: integer }),
    { investments: 0, deposits: 0, withdrawals: 0, openActAsSessions: 0 },
  ),
});

export const device: Decoder<Device> = object({
  id: string,
  // The investor docs: a missing name reads as "Unknown device".
  name: withDefault(string, "Unknown device"),
  location: withDefault(nullable(string), null),
  lastActiveAt: isoDateTime,
  current: withDefault(boolean, false),
});

export const note: Decoder<Note> = object({ id: string, body: string, by: actor, at: isoDateTime });

export const kycQueueItem: Decoder<KycQueueItem> = object({
  investorId: string,
  fullName: string,
  country: withDefault(nullable(string), null),
  documentType: withDefault(nullable(documentType), null),
  submittedAt: isoDateTime,
  waitingHours: withDefault(integer, 0),
  flags,
});

const image: Decoder<KycImage | null> = withDefault(nullable(object({ url: string, expiresAt: isoDateTime })), null);

export const kycReview: Decoder<KycReview> = object({
  status: kycStatus,
  rejection: withDefault(nullable(object({ reason: string, redoStep })), null),
  personal: withDefault(nullable(object({ fullName: string, dateOfBirth: isoDate, nationality: string })), null),
  address: withDefault(nullable(address), null),
  document: withDefault(nullable(object({ type: documentType, uploadedAt: isoDateTime })), null),
  selfie: withDefault(nullable(object({ uploadedAt: isoDateTime })), null),
  submittedAt: withDefault(nullable(isoDateTime), null),
  reviewedAt: withDefault(nullable(isoDateTime), null),
  images: withDefault(object({ documentFront: image, documentBack: image, selfie: image }), { documentFront: null, documentBack: null, selfie: null }),
  documentNumber: withDefault(nullable(string), null),
  ageYears: withDefault(nullable(integer), null),
  returnProductSlug: withDefault(nullable(string), null),
  flags,
  history: withDefault(
    array(object({ status: kycStatus, reason: withDefault(nullable(string), null), by: withDefault(nullable(actor), null), at: isoDateTime }), { skipInvalid: true }),
    [],
  ),
});

// The API sends { reasonCode, reason, redoStep } (the same names the reject call takes); the docs' { code, message } is read too.
export const rejectReason: Decoder<RejectReason> = either(
  object({ code: string, message: string, redoStep }),
  map(object({ reasonCode: string, reason: string, redoStep }), (r) => ({ code: r.reasonCode, message: r.reason, redoStep: r.redoStep })),
);

export const actAsLink: Decoder<ActAsLink> = object({
  sessionId: string,
  url: string,
  expiresAt: isoDateTime,
  othersActing: withDefault(array(object({ name: string, since: isoDateTime }), { skipInvalid: true }), []),
});

export const actAsSession: Decoder<ActAsSession> = object({ sessionId: string, investorId: string, admin: actor, startedAt: isoDateTime, endsAt: isoDateTime });

export const adjustment: Decoder<Adjustment> = object({
  id: string,
  investorId: string,
  amountCents: integer,
  transactionId: string,
  reason: string,
  by: withDefault(nullable(actor), null),
  at: isoDateTime,
});
