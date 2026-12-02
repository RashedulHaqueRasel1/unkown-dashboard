import type { CampaignStatus, ReviewStatus } from "@/types/products";

/** The admin Dashboard and Inbox, and the company Dashboard (A112 to A114, plan section 6). */

/** A112 "Waiting for you": how many of each are waiting for an admin. */
export type WaitingCounts = {
  applications: number;
  productReviews: number;
  requests: number;
  companyPauses: number;
  kyc: number;
  withdrawals: number;
  stuckPayouts: number;
};

/** A product whose sales data is late. `companyId` lets the link open the product as that company. */
export type DataLate = { productId: string; name: string; companyId: string | null; lateSince: string };

/** A112 "Needs attention". `ledgerBalanced` is null before the first hourly check. */
export type Attention = {
  dataLate: DataLate[];
  unansweredOver48h: number;
  depositsConfirmingOver1h: number;
  oldestWaiting: { kind: string; id: string; since: string } | null;
  reserveLow: boolean;
  companiesBehind: number;
  ledgerBalanced: boolean | null;
};

/** A live, paused or fully funded campaign, ending soonest first. */
export type LiveCampaign = {
  productId: string;
  name: string;
  companyName: string;
  companyId: string | null;
  status: CampaignStatus;
  poolCents: number;
  targetCapCents: number | null;
  endsAt: string | null;
};

/** A112. "Today" is the UTC day; counts may be up to a minute old. */
export type AdminDashboard = {
  investedNowCents: number;
  investorCount: number;
  todayDepositsCents: number;
  todayWithdrawalsCents: number;
  waiting: WaitingCounts;
  attention: Attention;
  liveCampaigns: LiveCampaign[];
};

export type InboxType = "application" | "product_review" | "request" | "company_pause" | "kyc" | "withdrawal" | "stuck_payout";

/** "warning" is over the time target (plan section 10); "alert" needs an admin now. */
export type InboxLevel = "normal" | "warning" | "alert";

/** One thing waiting for an admin. `link.companyId` lets a product link open as that company. */
export type InboxItem = {
  type: InboxType;
  id: string;
  title: string;
  subtitle: string | null;
  since: string;
  level: InboxLevel;
  link: { kind: string; id: string; companyId: string | null };
};

export type InboxCounts = Record<InboxType | "all", number>;

/** A113. Company pauses first, then the oldest. */
export type Inbox = { counts: InboxCounts; data: InboxItem[]; nextCursor: string | null };

/** A114 "To do". An unknown kind still shows its text. */
export type ToDoKind = "sales_due" | "unanswered_questions" | "changes_requested" | "request_decided" | "other";

export type ToDo = {
  kind: ToDoKind;
  text: string;
  productId: string | null;
  requestId: string | null;
  count: number | null;
  dueAt: string | null;
};

export type CompanyProductRow = {
  id: string;
  name: string;
  reviewStatus: ReviewStatus;
  campaignStatus: CampaignStatus | null;
  poolCents: number;
  targetCapCents: number | null;
  endsAt: string | null;
};

/** A114. Totals over the company's own products; never investor names or contacts. */
export type CompanyDashboard = {
  toDo: ToDo[];
  raisedCents: number;
  investorCount: number;
  paidToInvestorsCents: number;
  products: CompanyProductRow[];
};
