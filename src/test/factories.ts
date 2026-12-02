import type { AuditEntry } from "@/types/audit";
import type { AuthenticatorSetup, Invite, LoginChallenge, StaffSession, StaffUser } from "@/types/auth";
import type { Application, ApplicationDetail, CompanyAdmin, CompanyProfile, StoredFile, TeamMember } from "@/types/companies";
import type { Campaign, ChangeRequest, ProductAdmin } from "@/types/products";
import type { ProductUpdate, Question } from "@/types/content";
import type { ActAsLink, Device, InvestorAdmin, InvestorRow, KycQueueItem, KycReview, Note, RejectReason } from "@/types/investors";
import type { AdminCandle, SalesImport, SalesRow, SettlementPreview, UnitValueFormula } from "@/types/sales";
import type { DepositAdmin, WithdrawalAdmin } from "@/types/money";
import type { Emergency, FeeSettings, NetworkSetting, RuleSettings } from "@/types/settings";
import type { AdminDashboard, CompanyDashboard, Inbox, InboxItem } from "@/types/dashboard";
import type { SentMessage } from "@/types/messages";
import type { ApiError } from "@/types/shared";
import type { InvestmentDetail, PayoutPreview } from "@/types/investments";
import type { CompanyFunding, LedgerEntry, Treasury } from "@/types/treasury";

/**
 * Builders for test data: each gives a valid default, in the API's shape
 * (docs/admin/backend-docs), that a test overrides with only the fields it
 * cares about. Add one per shape as features land.
 */

export function makeApiError(overrides: Partial<ApiError> = {}): ApiError {
  return { code: "server_error", message: "Something went wrong on our side. Please try again in a moment.", status: 500, ...overrides };
}

export function makeAdmin(overrides: Partial<StaffUser> = {}): StaffUser {
  return {
    id: "stf_1",
    kind: "admin",
    name: "Arif Hossain",
    email: "arif@example.com",
    status: "active",
    companyRole: null,
    company: null,
    permissions: ["*"],
    lastSignInAt: "2026-12-01T09:00:00Z",
    createdAt: "2026-11-01T09:00:00Z",
    environment: "test",
    ...overrides,
  };
}

export function makeCompanyUser(overrides: Partial<StaffUser> = {}): StaffUser {
  return makeAdmin({
    id: "stf_9",
    kind: "company_user",
    name: "Rahim Uddin",
    email: "rahim@dhakatea.example",
    companyRole: "owner",
    company: { id: "co_1", slug: "dhaka-tea-co", name: "Dhaka Tea Co", status: "active" },
    permissions: [
      "company.profile.edit",
      "company.team.manage",
      "product.create",
      "product.edit_draft",
      "product.submit",
      "campaign.pause",
      "campaign.request",
      "sales.write",
      "content.write",
      "company.audit.read",
    ],
    ...overrides,
  });
}

export function makeChallenge(overrides: Partial<LoginChallenge> = {}): LoginChallenge {
  return { challengeToken: "chl_8d2", method: "totp", expiresAt: "2026-12-01T15:22:00Z", ...overrides };
}

export function makeSession(overrides: Partial<StaffSession> = {}): StaffSession {
  return { accessToken: "acc", refreshToken: "ref", accessExpiresAt: "2026-12-01T15:32:00Z", user: makeAdmin(), ...overrides };
}

export function makeInvite(overrides: Partial<Invite> = {}): Invite {
  return {
    email: "rahim@dhakatea.example",
    name: "Rahim Uddin",
    kind: "company_user",
    companyRole: "owner",
    companyName: "Dhaka Tea Co",
    invitedBy: "Arif",
    expiresAt: "2026-12-08T15:17:00Z",
    ...overrides,
  };
}

export function makeSetup(overrides: Partial<AuthenticatorSetup> = {}): AuthenticatorSetup {
  return {
    challengeToken: "chl_setup",
    totpSecret: "JBSWY3DPEHPK3PXP",
    otpauthUrl: "otpauth://totp/Vestora:rahim@dhakatea.example?secret=JBSWY3DPEHPK3PXP&issuer=Vestora",
    ...overrides,
  };
}

export function makeAuditEntry(overrides: Partial<AuditEntry> = {}): AuditEntry {
  return {
    id: "aud_91",
    at: "2026-12-01T15:17:04Z",
    actor: { kind: "admin", id: "stf_1", name: "Arif", onBehalfOf: { kind: "company", id: "co_1", name: "Dhaka Tea Co" } },
    action: "campaign.pause",
    entity: { type: "product", id: "prd_1", label: "Premium tea blend" },
    companyId: "co_1",
    changes: [{ field: "campaign.status", before: "live", after: "paused" }],
    reason: "Fire at the factory.",
    ip: "203.0.113.7",
    device: "Chrome on Windows",
    requestId: "req_4f1",
    ...overrides,
  };
}

export function makeApplication(overrides: Partial<Application> = {}): Application {
  return {
    id: "app_12",
    reference: "APP-1042",
    status: "received",
    company: {
      name: "SunHarvest Ltd",
      country: "BD",
      registrationNumber: "C-118220",
      website: "https://sunharvest.example",
      sector: "energy",
      annualRevenueBand: "1m_5m",
      raiseBand: "250k_1m",
    },
    contact: { fullName: "Nadia Karim", jobTitle: "CEO", email: "nadia@sunharvest.example", phone: "+8801712345678" },
    receivedAt: "2026-11-28T10:00:00Z",
    decidedAt: null,
    decidedBy: null,
    infoRequest: null,
    rejectionReason: null,
    companyId: null,
    duplicateOfId: null,
    ...overrides,
  };
}

export function makeApplicationDetail(overrides: Partial<ApplicationDetail> = {}): ApplicationDetail {
  return { ...makeApplication(), duplicates: [], ...overrides };
}

export function makeProfile(overrides: Partial<CompanyProfile> = {}): CompanyProfile {
  return {
    id: "co_1",
    slug: "dhaka-tea-co",
    verified: true,
    name: "Dhaka Tea Co",
    logoFileId: "fil_3",
    logoUrl: "https://cdn.example/c/dhaka.png",
    category: "food_and_drink",
    countries: ["BD", "GB"],
    foundedYear: 2018,
    employees: 85,
    about: "We grow, pack and sell black tea.",
    salesChannels: ["Retail shops", "Online"],
    valuationCents: 420000000,
    documents: [{ fileId: "fil_9", title: "Company registration" }],
    registrationNumber: "C-118220",
    website: "https://dhakatea.example",
    productCount: 3,
    raisedCents: 6000000,
    createdAt: "2026-11-01T09:00:00Z",
    ...overrides,
  };
}

export function makeCompanyAdmin(overrides: Partial<CompanyAdmin> = {}): CompanyAdmin {
  return { ...makeProfile(), status: "active", applicationId: "app_3", suspendedAt: null, suspensionReason: null, ...overrides };
}

export function makeTeamMember(overrides: Partial<TeamMember> = {}): TeamMember {
  return {
    userId: "stf_7",
    name: "Rahim Uddin",
    email: "rahim@dhakatea.example",
    role: "owner",
    status: "active",
    lastSignInAt: "2026-12-01T08:00:00Z",
    invitedAt: "2026-11-02T09:00:00Z",
    ...overrides,
  };
}

export function makeStoredFile(overrides: Partial<StoredFile> = {}): StoredFile {
  return {
    id: "fil_9",
    purpose: "document",
    name: "registration.pdf",
    sizeBytes: 120334,
    contentType: "application/pdf",
    url: "https://cdn.example/f/registration.pdf",
    createdAt: "2026-12-01T09:00:00Z",
    ...overrides,
  };
}

export function makeCampaign(overrides: Partial<Campaign> = {}): Campaign {
  return {
    status: "live",
    currency: "USD",
    targetCapCents: 5000000,
    poolCents: 3200000,
    investorCount: 214,
    startsAt: "2026-11-20T09:00:00Z",
    endsAt: "2026-12-05T13:00:00Z",
    runningCents: 1840000,
    runningCount: 96,
    autoRenewCount: 41,
    watcherCount: 312,
    pausedAt: null,
    pausedBy: null,
    pauseReason: null,
    pausesLast30Days: 0,
    ...overrides,
  };
}

export function makeProduct(overrides: Partial<ProductAdmin> = {}): ProductAdmin {
  return {
    id: "prd_1",
    slug: "dhaka-tea-co-premium-blend",
    company: { id: "co_1", slug: "dhaka-tea-co", name: "Dhaka Tea Co" },
    reviewStatus: "approved",
    name: "Premium tea blend",
    imageFileId: "fil_4",
    imageUrl: "https://cdn.example/p/123.jpg",
    category: "food_and_drink",
    description: "A black tea blend grown in Sylhet and sold in 340 shops.",
    plans: ["high_risk", "low_risk"],
    investorSharePercent: 40,
    limits: { minInvestmentCents: 5000, maxInvestmentCents: 500000 },
    forecast: { minPercent: 4, maxPercent: 7 },
    metrics: { priceCents: 500, marginPercent: 18, stockInMarket: 3150 },
    risks: [{ id: "rsk_1", text: "Tea prices rose 12% last year." }],
    documents: [{ fileId: "fil_9", title: "2025 accounts" }],
    campaign: makeCampaign(),
    proposedCampaign: { targetCapCents: null, startsAt: null, endsAt: null },
    reviewComments: [],
    openRequests: [],
    submittedAt: "2026-11-15T10:00:00Z",
    approvedAt: "2026-11-16T12:00:00Z",
    createdAt: "2026-11-14T09:00:00Z",
    ...overrides,
  };
}

/** A draft: no campaign yet, with the company's proposed target and dates. */
export function makeDraftProduct(overrides: Partial<ProductAdmin> = {}): ProductAdmin {
  return makeProduct({
    reviewStatus: "draft",
    campaign: null,
    proposedCampaign: { targetCapCents: 5000000, startsAt: "2026-12-10T09:00:00Z", endsAt: "2026-12-30T13:00:00Z" },
    submittedAt: null,
    approvedAt: null,
    ...overrides,
  });
}

export function makeRequest(overrides: Partial<ChangeRequest> = {}): ChangeRequest {
  return {
    id: "req_5",
    type: "resume",
    status: "pending",
    product: { id: "prd_1", name: "Premium tea blend" },
    company: { id: "co_1", name: "Dhaka Tea Co" },
    changes: {},
    current: {},
    reason: "The factory is repaired.",
    requestedBy: { kind: "company_user", id: "stf_7", name: "Rahim Uddin", onBehalfOf: null },
    requestedAt: "2026-12-01T16:00:00Z",
    decidedBy: null,
    decidedAt: null,
    decisionReason: null,
    ...overrides,
  };
}

export function makeEmergency(overrides: Partial<Emergency> = {}): Emergency {
  return { pauseInvestments: false, pauseDeposits: false, pauseWithdrawals: false, platformNotice: null, changedBy: null, changedAt: null, reason: null, ...overrides };
}

const companyActor = { kind: "company_user" as const, id: "stf_9", name: "Rahim Uddin", onBehalfOf: null };

export function makeSalesRow(overrides: Partial<SalesRow> = {}): SalesRow {
  return {
    period: "2026-12-01T00:00:00Z",
    interval: "1d",
    unitsSold: 281,
    revenueCents: 140500,
    profitCents: 25290,
    stockInMarket: 3150,
    enteredBy: companyActor,
    enteredAt: "2026-12-02T00:10:00Z",
    flag: null,
    releasedBy: null,
    lockedAt: null,
    ...overrides,
  };
}

export function makeSalesImport(overrides: Partial<SalesImport> = {}): SalesImport {
  return {
    importId: "imp_3",
    expiresAt: "2026-12-02T16:00:00Z",
    summary: { rows: 3, new: 1, changed: 1, unchanged: 0, errors: 1, warnings: 0 },
    rows: [
      { row: 2, period: "2026-11-14T00:00:00Z", action: "error", message: "revenue 12,40O isn't a number", before: null, after: null },
      { row: 3, period: "2026-11-28T00:00:00Z", action: "change", message: null, before: { revenueCents: 120000 }, after: { revenueCents: 125000 } },
      { row: 4, period: "2026-11-29T00:00:00Z", action: "new", message: null, before: null, after: { revenueCents: 1000 } },
    ],
    committedAt: null,
    ...overrides,
  };
}

export function makeSettlement(overrides: Partial<SettlementPreview> = {}): SettlementPreview {
  return {
    currency: "USD",
    investmentsAffected: 96,
    underpaid: { count: 10, totalCents: 4210 },
    overpaid: { count: 86, totalCents: 31800, recoverableNowCents: 29500, notRecoverableCents: 2300, investorsShortCount: 4 },
    candlesChanged: 25,
    runningInvestmentsAffected: 41,
    ...overrides,
  };
}

export function makeFormula(overrides: Partial<UnitValueFormula> = {}): UnitValueFormula {
  return {
    type: "profit_based",
    startUnitValue: 100,
    interval: "1h",
    maxChangePercent: 2,
    effectiveFrom: "2026-11-20T09:00:00Z",
    history: [{ type: "profit_based", startUnitValue: 100, interval: "1h", effectiveFrom: "2026-11-20T09:00:00Z", setBy: { kind: "admin", id: "stf_1", name: "Arif", onBehalfOf: null }, reason: "Launch." }],
    ...overrides,
  };
}

export function makeCandle(overrides: Partial<AdminCandle> = {}): AdminCandle {
  return { t: "2026-11-30T00:00:00Z", o: 121.1, h: 121.6, l: 121, c: 121.38, source: "formula", editedBy: null, usedInPayouts: true, ...overrides };
}

export function makeUpdate(overrides: Partial<ProductUpdate> = {}): ProductUpdate {
  return { id: "upd_1", title: "New shop in Chattogram", body: "We opened a new shop.", postedAt: "2026-11-20T10:00:00Z", editedAt: null, hidden: false, author: companyActor, ...overrides };
}

export function makeQuestion(overrides: Partial<Question> = {}): Question {
  return {
    id: "q_1",
    productId: "prd_1",
    productName: null,
    body: "Where is the tea packed?",
    askedBy: "Amina R.",
    askedAt: "2026-11-21T09:00:00Z",
    answer: null,
    hidden: false,
    ...overrides,
  };
}

export function makeInvestorRow(overrides: Partial<InvestorRow> = {}): InvestorRow {
  return {
    id: "inv_u_7a21",
    fullName: "Amina Rahman",
    username: "amina90",
    phoneMasked: "+880 17•• •••678",
    emailMasked: "a••••@gmail.com",
    country: "BD",
    status: "active",
    kycStatus: "approved",
    currency: "USD",
    totalCents: 524000,
    joinedAt: "2026-11-03T08:00:00Z",
    lastSeenAt: "2026-12-01T14:00:00Z",
    ...overrides,
  };
}

export function makeInvestor(overrides: Partial<InvestorAdmin> = {}): InvestorAdmin {
  return {
    ...makeInvestorRow(),
    phone: "+880 1712 345678",
    email: "amina@gmail.com",
    address: { line1: "12 Lake Road", line2: null, city: "Dhaka", postcode: "1212", country: "BD" },
    dateOfBirth: "1990-04-21",
    twoFactorEnabled: true,
    wallet: {
      currency: "USD",
      totalCents: 524000,
      availableCents: 65000,
      lockedLowRiskCents: 400000,
      inHighRiskCents: 59000,
      pendingCents: 0,
      unwithdrawnProfitCents: 1990,
      nextUnlockAt: "2026-12-14T15:17:00Z",
      nextPayoutAt: null,
    },
    portfolio: { currency: "USD", investedNowCents: 459000, currentValueCents: 462240, allTimeProfitCents: 31240 },
    frozen: null,
    flags: [],
    counts: { investments: 14, deposits: 3, withdrawals: 1, openActAsSessions: 0 },
    ...overrides,
  };
}

export function makeKycReview(overrides: Partial<KycReview> = {}): KycReview {
  return {
    status: "pending",
    rejection: null,
    personal: { fullName: "Amina Rahman", dateOfBirth: "1990-04-21", nationality: "BD" },
    address: { line1: "12 Lake Road", line2: null, city: "Dhaka", postcode: "1212", country: "BD" },
    document: { type: "passport", uploadedAt: "2026-11-30T15:55:00Z" },
    selfie: { uploadedAt: "2026-11-30T15:58:00Z" },
    submittedAt: "2026-11-30T16:00:00Z",
    reviewedAt: null,
    images: {
      documentFront: { url: "https://files.example.com/front", expiresAt: "2026-12-01T15:22:00Z" },
      documentBack: null,
      selfie: { url: "https://files.example.com/selfie", expiresAt: "2026-12-01T15:22:00Z" },
    },
    documentNumber: "A01234567",
    ageYears: 36,
    returnProductSlug: "dhaka-tea-co-premium-blend",
    flags: [],
    history: [],
    ...overrides,
  };
}

export function makeKycQueueItem(overrides: Partial<KycQueueItem> = {}): KycQueueItem {
  return { investorId: "inv_u_7a21", fullName: "Amina Rahman", country: "BD", documentType: "passport", submittedAt: "2026-11-30T16:00:00Z", waitingHours: 22, flags: [], ...overrides };
}

export function makeRejectReason(overrides: Partial<RejectReason> = {}): RejectReason {
  return { code: "document_blurry", message: "The photo of your ID is blurry.", redoStep: "document", ...overrides };
}

export function makeDevice(overrides: Partial<Device> = {}): Device {
  return { id: "dev_1", name: "Chrome on Windows", location: "Dhaka, Bangladesh", lastActiveAt: "2026-12-01T15:00:00Z", current: false, ...overrides };
}

export function makeNote(overrides: Partial<Note> = {}): Note {
  return { id: "note_1", body: "Called about a late payout.", by: { kind: "admin", id: "stf_1", name: "Arif", onBehalfOf: null }, at: "2026-12-01T10:00:00Z", ...overrides };
}

export function makeActAsLink(overrides: Partial<ActAsLink> = {}): ActAsLink {
  return { sessionId: "act_3", url: "https://app.example.com/act-as?token=ast_1", expiresAt: "2026-12-01T15:18:04Z", othersActing: [], ...overrides };
}

export function makeDeposit(overrides: Partial<DepositAdmin> = {}): DepositAdmin {
  return {
    id: "dep_1",
    status: "completed",
    currency: "USD",
    amountCents: 101990,
    reference: "DEP-10482",
    createdAt: "2026-11-30T15:17:04Z",
    completedAt: "2026-11-30T15:20:00Z",
    crypto: {
      asset: "USDT",
      network: "TRC20",
      address: "TXYZ1234abcd5678efgh9112ijkm3456mn",
      txHash: "9f".repeat(32),
      explorerUrl: "https://tronscan.org/#/transaction/9f",
      confirmations: 20,
      confirmationsRequired: 20,
    },
    investor: { id: "inv_u_7a21", name: "Amina Rahman" },
    adminStatus: "credited",
    provider: { name: "Provider", paymentId: "pay_88", receivedAt: "2026-11-30T15:17:00Z" },
    onChainAmount: "1019.904512",
    matchedBy: null,
    note: null,
    ...overrides,
  };
}

export function makeWithdrawal(overrides: Partial<WithdrawalAdmin> = {}): WithdrawalAdmin {
  return {
    id: "wd_1",
    status: "pending",
    currency: "USD",
    reference: "WDR-2041",
    createdAt: "2026-12-02T10:00:00Z",
    completedAt: null,
    crypto: null,
    investor: { id: "inv_u_7a21", name: "Amina Rahman", joinedAt: "2026-11-03T08:00:00Z", kycStatus: "approved" },
    reviewStatus: "awaiting_review",
    address: { id: "wa_1", name: "My Trust Wallet", asset: "USDT", network: "TRC20", address: "TXYZ1234abcd5678efgh9112ijkm3456mn", addedAt: "2026-11-05T10:00:00Z", addedBy: "investor" },
    quote: { amountCents: 101990, profitPartCents: 1990, withdrawalFeeCents: 49, networkFeeCents: 100, receiveCents: 101841 },
    flags: [],
    history: { depositedCents: 150000, investedCents: 100000, withdrawnCents: 0, lastWithdrawalAt: null },
    decidedBy: null,
    decidedAt: null,
    rejectionReason: null,
    holdNote: null,
    ...overrides,
  };
}

export function makeNetworkSetting(overrides: Partial<NetworkSetting> = {}): NetworkSetting {
  return {
    asset: "USDT",
    network: "TRC20",
    depositsOpen: true,
    withdrawalsOpen: true,
    minDepositCents: 2000,
    minWithdrawalCents: 2000,
    networkFeeCents: 100,
    confirmationsRequired: null,
    typicalMinutes: 3,
    sortOrder: 1,
    updatedBy: null,
    updatedAt: "2026-12-01T09:00:00Z",
    ...overrides,
  };
}

const ARIF = { kind: "admin" as const, id: "stf_1", name: "Arif", onBehalfOf: null };

export function makeInvestment(overrides: Partial<InvestmentDetail> = {}): InvestmentDetail {
  return {
    id: "inv_8f2c",
    product: { slug: "dhaka-tea-co-premium-blend", name: "Premium tea blend", imageUrl: null, companyName: "Dhaka Tea Co" },
    productId: "prd_1",
    companyId: "co_1",
    investor: { id: "inv_u_7a21", name: "Amina Rahman" },
    plan: "high_risk",
    lockDays: 1,
    currency: "USD",
    amountCents: 100000,
    status: "calculating",
    autoRenew: false,
    createdAt: "2026-11-29T15:17:00Z",
    maturesAt: "2026-11-30T15:17:00Z",
    cancellableUntil: "2026-11-29T15:32:00Z",
    startUnitValue: 120,
    currentUnitValue: 121.38,
    currentValueCents: 101150,
    result: null,
    renewedFromId: null,
    renewedToId: null,
    transactionFeePercent: 2.5,
    createdBy: null,
    calculation: null,
    stuck: null,
    events: [],
    ...overrides,
  };
}

export function makePayoutPreview(overrides: Partial<PayoutPreview> = {}): PayoutPreview {
  return { startUnitValue: 120, endUnitValue: 122.4, grossCents: 102000, profitCents: 2000, lowRiskFloorApplied: false, transactionFeeCents: 50, payoutCents: 101950, periodsUsed: null, ...overrides };
}

export function makeLedgerEntry(overrides: Partial<LedgerEntry> = {}): LedgerEntry {
  return {
    id: "led_501",
    at: "2026-12-01T15:17:04Z",
    type: "reserve_top_up",
    from: "outside",
    to: "reserve_fund",
    amountCents: 5000000,
    investorId: null,
    investmentId: null,
    productId: null,
    companyId: null,
    reference: "Owner transfer",
    note: null,
    by: ARIF,
    reversesId: null,
    ...overrides,
  };
}

export function makeTreasury(overrides: Partial<Treasury> = {}): Treasury {
  return {
    currency: "USD",
    balances: {
      reserveFundCents: 25000000,
      platformRevenueCents: 1840000,
      investorAvailableCents: 98200000,
      investorPendingCents: 2100000,
      frozenInProductsCents: 124050000,
      netSentToCompaniesCents: 61000000,
    },
    products: [{ productId: "prd_1", name: "Premium tea blend", companyName: "Dhaka Tea Co", frozenCents: 3200000 }],
    platformCosts: { lowRiskProtectionCents: 41000, notRecoveredCents: 2300, underpaidSettlementsCents: 4210 },
    companiesBehind: [{ companyId: "co_1", name: "Dhaka Tea Co", outstandingCents: 18600, oldestDueAt: "2026-11-24T00:00:00Z" }],
    reserveLow: false,
    checks: { balanced: true, differenceCents: 0, checkedAt: "2026-12-01T15:00:00Z" },
    ...overrides,
  };
}

export function makeFunding(overrides: Partial<CompanyFunding> = {}): CompanyFunding {
  return {
    currency: "USD",
    companyId: "co_1",
    sentCents: 6000000,
    profitShareDueCents: 1860000,
    receivedCents: 1841400,
    outstandingCents: 18600,
    byProduct: [{ productId: "prd_1", name: "Premium tea blend", sentCents: 3000000, profitShareDueCents: 1012000, receivedCents: 993400, outstandingCents: 18600, dueThrough: "2026-11-24T00:00:00Z" }],
    entries: [makeLedgerEntry({ type: "company_sent", from: "reserve_fund", to: "company:co_1", amountCents: 3000000, companyId: "co_1" })],
    ...overrides,
  };
}

export function makeFees(overrides: Partial<FeeSettings> = {}): FeeSettings {
  return {
    current: { transactionFeePercent: 2.5, withdrawalFeePercent: 2.5, effectiveFrom: "2026-11-01T00:00:00Z" },
    scheduled: null,
    history: [{ transactionFeePercent: 2.5, withdrawalFeePercent: 2.5, effectiveFrom: "2026-11-01T00:00:00Z", setBy: { kind: "admin", id: "stf_1", name: "Arif", onBehalfOf: null }, reason: "Launch." }],
    ...overrides,
  };
}

export function makeRules(overrides: Partial<RuleSettings> = {}): RuleSettings {
  return { cancelWindowMinutes: 15, addressCoolingOffHours: 24, dataLateAfterMinutes: 60, unusualValueFactor: 3, companyPaymentDueDays: 7, reserveAlertBelowCents: 1000000, ...overrides };
}

export function makeSentMessage(overrides: Partial<SentMessage> = {}): SentMessage {
  return {
    id: "msg_1",
    audience: { type: "product_investors", productId: "prd_1", investorIds: [] },
    title: "Factory update",
    body: "Premium tea blend is paused while the factory is repaired. Your money is safe.",
    link: { kind: "product", id: "dhaka-tea-co-premium-blend" },
    recipientCount: 214,
    sentBy: { kind: "admin", id: "stf_1", name: "Arif", onBehalfOf: null },
    sentAt: "2026-12-02T10:00:00Z",
    ...overrides,
  };
}

export function makeAdminDashboard(overrides: Partial<AdminDashboard> = {}): AdminDashboard {
  return {
    investedNowCents: 124050000,
    investorCount: 3214,
    todayDepositsCents: 4820000,
    todayWithdrawalsCents: 2194000,
    waiting: { applications: 3, productReviews: 2, requests: 1, companyPauses: 1, kyc: 4, withdrawals: 2, stuckPayouts: 1 },
    attention: {
      dataLate: [{ productId: "prd_1", name: "Premium tea blend", companyId: "co_1", lateSince: "2026-12-01T13:00:00Z" }],
      unansweredOver48h: 5,
      depositsConfirmingOver1h: 2,
      oldestWaiting: { kind: "application", id: "app_12", since: "2026-11-28T10:00:00Z" },
      reserveLow: false,
      companiesBehind: 1,
      ledgerBalanced: true,
    },
    liveCampaigns: [{ productId: "prd_1", name: "Premium tea blend", companyName: "Dhaka Tea Co", companyId: "co_1", status: "live", poolCents: 3200000, targetCapCents: 5000000, endsAt: "2026-12-05T13:00:00Z" }],
    ...overrides,
  };
}

export function makeInboxItem(overrides: Partial<InboxItem> = {}): InboxItem {
  return {
    type: "company_pause",
    id: "prd_1",
    title: "Paused by company · Premium tea blend",
    subtitle: 'Dhaka Tea Co · "Fire at the factory."',
    since: "2026-12-01T15:05:00Z",
    level: "alert",
    link: { kind: "product", id: "prd_1", companyId: "co_1" },
    ...overrides,
  };
}

export function makeInbox(overrides: Partial<Inbox> = {}): Inbox {
  return {
    counts: { all: 12, application: 3, product_review: 2, request: 1, company_pause: 1, kyc: 4, withdrawal: 2, stuck_payout: 1 },
    data: [makeInboxItem()],
    nextCursor: null,
    ...overrides,
  };
}

export function makeCompanyDashboard(overrides: Partial<CompanyDashboard> = {}): CompanyDashboard {
  return {
    toDo: [
      { kind: "sales_due", productId: "prd_1", requestId: null, count: null, text: "Send today's sales data", dueAt: "2026-12-01T15:00:00Z" },
      { kind: "unanswered_questions", productId: null, requestId: null, count: 2, text: "2 questions waiting for an answer", dueAt: null },
    ],
    raisedCents: 3200000,
    investorCount: 214,
    paidToInvestorsCents: 1860000,
    products: [{ id: "prd_1", name: "Premium tea blend", reviewStatus: "approved", campaignStatus: "live", poolCents: 3200000, targetCapCents: 5000000, endsAt: "2026-12-05T13:00:00Z" }],
    ...overrides,
  };
}
