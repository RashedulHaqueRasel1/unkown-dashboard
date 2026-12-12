import { array, boolean, integer, isoDateTime, nullable, object, oneOf, string, withDefault, type Decoder } from "@/lib/api/decode";
import { actor } from "@/lib/api/schemas/audit";
import type { AdminWallet, CompanyFunding, CompanyLedger, LedgerEntry, ProductFunding, RoundFunding, Treasury } from "@/types/treasury";

/** Decoders for docs/admin/backend-docs/09-money-flow.md. Every amount is required: a balance is never guessed. */

export const ledgerEntry: Decoder<LedgerEntry> = object({
  id: string,
  at: isoDateTime,
  type: string,
  from: string,
  to: string,
  amountCents: integer,
  investorId: withDefault(nullable(string), null),
  investmentId: withDefault(nullable(string), null),
  productId: withDefault(nullable(string), null),
  companyId: withDefault(nullable(string), null),
  reference: withDefault(nullable(string), null),
  note: withDefault(nullable(string), null),
  by: withDefault(nullable(actor), null),
  reversesId: withDefault(nullable(string), null),
});

/** A115. A missing `checks` reads as "not checked yet", never as balanced. */
export const treasury: Decoder<Treasury> = object({
  currency: withDefault(string, "USD"),
  balances: object({
    reserveFundCents: integer,
    platformRevenueCents: integer,
    investorAvailableCents: integer,
    investorPendingCents: integer,
    frozenInProductsCents: integer,
    netSentToCompaniesCents: integer,
  }),
  products: withDefault(array(object({ productId: string, name: string, companyName: withDefault(string, ""), frozenCents: integer })), []),
  platformCosts: object({ lowRiskProtectionCents: integer, notRecoveredCents: integer, underpaidSettlementsCents: integer }),
  companiesBehind: withDefault(array(object({ companyId: string, name: string, outstandingCents: integer, oldestDueAt: withDefault(nullable(isoDateTime), null) })), []),
  reserveLow: withDefault(boolean, false),
  roundExposureCents: withDefault(integer, 0),
  reserveShort: withDefault(boolean, false),
  reserveByTx: withDefault(boolean, false),
  adminWallet: withDefault(nullable((input, path) => adminWallet(input, path)), null),
  companies: withDefault(array((input, path) => companyLedger(input, path), { skipInvalid: true }), [] as CompanyLedger[]),
  checks: withDefault(nullable(object({ balanced: boolean, differenceCents: withDefault(integer, 0), checkedAt: isoDateTime })), null),
});

const productFunding: Decoder<ProductFunding> = object({
  productId: string,
  name: string,
  sentCents: integer,
  profitShareDueCents: integer,
  receivedCents: integer,
  outstandingCents: integer,
  dueThrough: withDefault(nullable(isoDateTime), null),
});

const roundFunding: Decoder<RoundFunding> = object({
  productId: string,
  name: string,
  round: integer,
  plan: oneOf(["high_risk", "low_risk"] as const),
  raisedCents: integer,
  releasedCents: integer,
  repaidCents: integer,
  owedCents: integer,
  shortCents: integer,
  debtCents: integer,
  balanceCents: withDefault(integer, 0),
  releasableCents: withDefault(integer, 0),
  status: withDefault(nullable(string), null),
  payoutAt: withDefault(nullable(isoDateTime), null),
});

const adminWallet: Decoder<AdminWallet> = object({
  fundingRaisedCents: integer,
  paidToInvestorsCents: integer,
  paidToCompaniesCents: integer,
  receivedFromCompaniesCents: integer,
  reserveFundCents: integer,
  investorWalletsCents: integer,
  runningInvestmentsCents: integer,
  platformRevenueCents: integer,
  companiesOweCents: integer,
  adminOwesCompaniesCents: integer,
  debtToReserveCents: integer,
});

const companyLedger: Decoder<CompanyLedger> = object({
  companyId: string,
  name: string,
  raisedCents: integer,
  paidCents: integer,
  receivedCents: integer,
  debtCents: integer,
  balanceCents: integer,
  rounds: withDefault(array(roundFunding, { skipInvalid: true }), [] as RoundFunding[]),
});

/** A120, A124. */
export const companyFunding: Decoder<CompanyFunding> = object({
  currency: withDefault(string, "USD"),
  companyId: string,
  sentCents: integer,
  profitShareDueCents: integer,
  receivedCents: integer,
  outstandingCents: integer,
  byProduct: withDefault(array(productFunding), [] as ProductFunding[]),
  rounds: withDefault(array(roundFunding, { skipInvalid: true }), [] as RoundFunding[]),
  roundDebtCents: withDefault(integer, 0),
  balanceCents: withDefault(integer, 0),
  entries: withDefault(array(ledgerEntry, { skipInvalid: true }), [] as LedgerEntry[]),
});
