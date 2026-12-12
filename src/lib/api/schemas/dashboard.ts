import { array, boolean, integer, isoDateTime, nullable, object, oneOf, string, withDefault, type Decoder } from "@/lib/api/decode";
import type { AdminDashboard, CompanyDashboard, Inbox, InboxCounts, InboxItem, ToDo } from "@/types/dashboard";

/** Decoders for the Dashboards and the Inbox (A112 to A114). */

const count = withDefault(integer, 0);
const companyId = withDefault(nullable(string), null);
const CAMPAIGN = ["scheduled", "live", "paused", "fully_funded", "closed", "completed"] as const;

/**
 * A112. The money figures and the waiting counts are required: a missing one
 * would read as "nothing waiting". A broken late-data or campaign row is left
 * out rather than hiding the dashboard.
 */
export const dashboardWaiting: Decoder<AdminDashboard["waiting"]> = object({
  applications: integer,
  productReviews: integer,
  requests: integer,
  companyPauses: integer,
  kyc: integer,
  withdrawals: integer,
  stuckPayouts: integer,
});

export const dashboardAttention: Decoder<AdminDashboard["attention"]> = object({
  dataLate: withDefault(array(object({ productId: string, name: string, companyId, lateSince: isoDateTime }), { skipInvalid: true }), []),
  unansweredOver48h: count,
  depositsConfirmingOver1h: count,
  oldestWaiting: withDefault(nullable(object({ kind: string, id: string, since: isoDateTime })), null),
  reserveLow: withDefault(boolean, false),
  companiesBehind: count,
  ledgerBalanced: withDefault(nullable(boolean), null),
});

export const adminDashboard: Decoder<AdminDashboard> = object({
  investedNowCents: integer,
  investorCount: integer,
  todayDepositsCents: integer,
  todayWithdrawalsCents: integer,
  waiting: dashboardWaiting,
  attention: dashboardAttention,
  liveCampaigns: withDefault(
    array(
      object({
        productId: string,
        name: string,
        companyName: string,
        companyId,
        status: oneOf(CAMPAIGN),
        poolCents: integer,
        targetCapCents: withDefault(nullable(integer), null),
        endsAt: withDefault(nullable(isoDateTime), null),
      }),
      { skipInvalid: true },
    ),
    [],
  ),
});

/** A113 `counts`. A type the API leaves out has nothing waiting. */
export const inboxCounts: Decoder<InboxCounts> = object({
  all: integer,
  application: count,
  product_review: count,
  request: count,
  company_pause: count,
  kyc: count,
  withdrawal: count,
  stuck_payout: count,
});

/** An item of a type this screen doesn't know is left out; the count still shows it under All. */
const inboxItem: Decoder<InboxItem> = object({
  type: oneOf(["application", "product_review", "request", "company_pause", "kyc", "withdrawal", "stuck_payout"] as const),
  id: string,
  title: string,
  subtitle: withDefault(nullable(string), null),
  since: isoDateTime,
  level: oneOf(["normal", "warning", "alert"] as const, "normal"),
  link: object({ kind: string, id: string, companyId }),
});

/** A113. */
export const inbox: Decoder<Inbox> = object({
  counts: inboxCounts,
  data: array(inboxItem, { skipInvalid: true }),
  nextCursor: withDefault(nullable(string), null),
});

const toDo: Decoder<ToDo> = object({
  kind: oneOf(["sales_due", "unanswered_questions", "changes_requested", "request_decided", "other"] as const, "other"),
  text: string,
  productId: withDefault(nullable(string), null),
  requestId: withDefault(nullable(string), null),
  count: withDefault(nullable(integer), null),
  dueAt: withDefault(nullable(isoDateTime), null),
});

/** A114. */
export const companyDashboard: Decoder<CompanyDashboard> = object({
  toDo: withDefault(array(toDo, { skipInvalid: true }), []),
  raisedCents: integer,
  investorCount: integer,
  paidToInvestorsCents: integer,
  products: withDefault(
    array(
      object({
        id: string,
        name: string,
        reviewStatus: oneOf(["draft", "in_review", "changes_requested", "approved"] as const),
        campaignStatus: withDefault(nullable(oneOf(CAMPAIGN)), null),
        poolCents: count,
        targetCapCents: withDefault(nullable(integer), null),
        endsAt: withDefault(nullable(isoDateTime), null),
      }),
      { skipInvalid: true },
    ),
    [],
  ),
});
