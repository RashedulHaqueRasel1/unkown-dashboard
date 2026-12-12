import type { TeamAdmin } from "@/types/investor-teams";
import type { AuditEntry } from "@/types/audit";
import type { AuthenticatorSetup, Invite, LoginChallenge, StaffSession, StaffUser } from "@/types/auth";
import type { Application, ApplicationDetail, CompanyAdmin, CompanyProfile, StoredFile, TeamMember } from "@/types/companies";
import type { Campaign, ChangeRequest, ProductAdmin, RoundTerms } from "@/types/products";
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
import type { Overview } from "@/types/overview";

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
    legalName: "Dhaka Tea Company Limited",
    tagline: "Black tea, grown and packed in Sylhet.",
    legalStructure: "private_limited",
    tradeLicenseNumber: "TRAD/DNCC/012345",
    taxId: "123456789012",
    address: { line: "House 12, Road 5", city: "Dhaka", postalCode: "1212", country: "BD" },
    contactEmail: "investors@dhakatea.example",
    contactPhone: "+8801712345678",
    socialLinks: { linkedin: "https://linkedin.com/company/dhakatea" },
    leaders: [{ name: "Nadia Rahman", role: "Managing Director", linkedinUrl: null }],
    certifications: ["BSTI"],
    annualRevenueCents: 125000000,
    auditor: "Rahman Rahman Huq",
    bankName: "BRAC Bank",
    trustChecks: ["registration", "tax"],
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
    images: [{ fileId: "fil_4", url: "https://cdn.example/p/123.jpg" }],
    companyDebtCents: 0,
    category: "food_and_drink",
    description: "A black tea blend grown in Sylhet and sold in 340 shops.",
    plans: ["low_risk"],
    investorSharePercent: null,
    limits: { minInvestmentCents: 5000, maxInvestmentCents: 500000 },
    forecast: { minPercent: 4, maxPercent: 7 },
    metrics: { priceCents: 500, marginPercent: 18, stockInMarket: 3150 },
    risks: [{ id: "rsk_1", text: "Tea prices rose 12% last year." }],
    documents: [{ fileId: "fil_9", title: "2025 accounts" }],
    campaign: makeCampaign(),
    proposedCampaign: { targetCapCents: null, startsAt: null, endsAt: null },
    fundingModel: "round",
    round: makeRoundTerms(),
    reviewComments: [],
    openRequests: [],
    submittedAt: "2026-11-15T10:00:00Z",
    approvedAt: "2026-11-16T12:00:00Z",
    createdAt: "2026-11-14T09:00:00Z",
    ...overrides,
  };
}

/**
 * A Low risk funding round, the plan's example: $20,000 of the company's own,
 * raising $30,000 from 6 to 15 Dec at a fixed 6.5%, work to 30 Dec, paid 31 Dec.
 */
export function makeRoundTerms(overrides: Partial<RoundTerms> = {}): RoundTerms {
  return {
    plan: "low_risk",
    ownContributionCents: 2000000,
    fixedReturnPercent: 6.5,
    returnMinPercent: 5,
    returnMaxPercent: 8,
    slotTerms: [],
    slotHours: [],
    slotRates: [],
    workEndsAt: "2026-12-30T23:59:00Z",
    payoutAt: "2026-12-31T09:00:00Z",
    money: {
      raisedCents: 3000000,
      releasedAt: null,
      releasedCents: 0,
      repaidCents: 0,
      runningCents: 3000000,
      owedCents: 3195000,
      cashCents: 3000000,
      shortCents: 195000,
      reserveCents: 0,
      debtCents: 0,
    },
    ...overrides,
  };
}

export function makeRoundProduct(overrides: Partial<ProductAdmin> = {}): ProductAdmin {
  return makeProduct({
    fundingModel: "round",
    plans: ["low_risk"],
    forecast: { minPercent: null, maxPercent: null },
    campaign: makeCampaign({ targetCapCents: 3000000, poolCents: 3000000, startsAt: "2026-12-06T00:00:00Z", endsAt: "2026-12-15T23:59:00Z" }),
    round: makeRoundTerms(),
    ...overrides,
  });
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
    send: null,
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
    roundExposureCents: 0,
    reserveShort: false,
    reserveByTx: false,
    adminWallet: null,
    companies: [],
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
    rounds: [],
    roundDebtCents: 0,
    balanceCents: 0,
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
  return { cancelWindowMinutes: 15, addressCoolingOffHours: 24, newAddressEveryHours: 4, dataLateAfterMinutes: 60, unusualValueFactor: 3, companyPaymentDueDays: 7, reserveAlertBelowCents: 1000000, ...overrides };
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

/** The live Overview as the API answers it: every field set, one of each list. */
export function makeOverview(overrides: Partial<Overview> = {}): Overview {
  const flow = (cents: number, count: number) => ({ cents, count });
  const round = { productId: "prd_1", name: "Tea Garden", companyName: "Green Leaf", plan: "low_risk", status: "live", at: "2026-12-12T10:00:00Z", poolCents: 50000, targetCapCents: 100000 };
  return {
    generatedAt: "2026-12-10T15:30:00Z",
    version: 7,
    range: "today",
    window: { from: "2026-12-09T18:00:00Z", to: "2026-12-10T15:30:00Z", stepMs: 3_600_000 },
    totals: {
      investors: 19,
      activeInvestors: 2,
      repeatInvestors: 1,
      frozenInvestors: 1,
      kyc: { not_started: 11, pending: 1, approved: 6, rejected: 1 },
      companies: 5,
      activeCompanies: 5,
      suspendedCompanies: 0,
      rounds: { comingSoon: 2, live: 2, inProgress: 0, finished: 0 },
    },
    money: {
      reserveFundCents: 500000,
      reserveAlertBelowCents: 1000000,
      roundExposureCents: 5100,
      walletsCents: 900000,
      owedToInvestorsCents: 600000,
      freeReserveCents: 300000,
      reserveBacked: false,
      reserveState: "low",
      investorWalletsCents: 1518398,
      investorAvailableCents: 1429898,
      investorPendingCents: 88500,
      runningInvestmentsCents: 60000,
      platformRevenueCents: 106,
      expensesAllTimeCents: 25000,
      companiesOweCents: 5100,
      adminOwesCompaniesCents: 0,
      debtToReserveCents: 0,
      ledger: { balanced: true, differenceCents: 0, checkedAt: "2026-12-10T15:00:00Z" },
    },
    cashIn: { pendingCents: 10000, pendingCount: 1, stuckOver1h: 0 },
    cashOut: { waitingReview: flow(20000, 1), onHold: flow(0, 0), approvedToSend: flow(0, 0) },
    period: {
      invested: flow(60000, 2),
      deposits: flow(10000, 1),
      withdrawals: flow(5000, 1),
      payouts: flow(0, 0),
      netFlowCents: 5000,
      investors: 1,
      newInvestors: 1,
      firstTimeInvestors: 1,
      averageInvestmentCents: 30000,
      byPlan: [{ plan: "low_risk", cents: 40000, count: 1 }, { plan: "high_risk", cents: 20000, count: 1 }],
      slots: [{ slotHours: 4, cents: 20000, count: 1 }],
      cancelled: 0,
      investorProfitCents: 0,
      investorLossCents: 0,
      topInvestors: [{ investorId: "usr_1", username: "demo_investor", cents: 60000, count: 2 }],
      revenueCents: 106,
      costs: { lowRiskProtectionCents: 0, notRecoveredCents: 0, underpaidSettlementsCents: 0, reserveCoveredCompaniesCents: 0, expensesCents: 25000, totalCents: 25000 },
      profitCents: -24894,
      expensesByCategory: [{ category: "servers", cents: 25000, count: 1 }],
      depositsFailed: 0,
      firstTimeDepositors: 1,
      depositsByCoin: [{ asset: "USDT", network: "TRC20", cents: 10000, count: 1 }],
      withdrawalsRejected: 0,
      withdrawalsFailed: 0,
      averageApprovalMs: 2_700_000,
      changes: { invested: 50, deposits: null, withdrawals: -20, payouts: 0 },
    },
    series: [
      { at: "2026-12-10T12:00:00Z", invested: 0, deposits: 10000, withdrawals: 0, payouts: 0 },
      { at: "2026-12-10T13:00:00Z", invested: 60000, deposits: 0, withdrawals: 5000, payouts: 0 },
    ],
    obligations: {
      windows: [
        { within: "24h", investments: 0, principalCents: 0, profitCents: 0, totalCents: 0 },
        { within: "7d", investments: 0, principalCents: 0, profitCents: 0, totalCents: 0 },
        { within: "30d", investments: 2, principalCents: 60000, profitCents: 5100, totalCents: 65100 },
      ],
      reserveFundCents: 500000,
      shortSoon: [],
    },
    companies: [{ companyId: "co_1", name: "Green Leaf", raisedCents: 60000, paidCents: 0, receivedCents: 0, debtCents: 0, balanceCents: -5100, liveRounds: 1, rounds: 2 }],
    companiesBehind: [],
    countdowns: { closing: [round], opening: [], payouts: [{ ...round, at: "2027-01-10T10:00:00Z" }], slots: [] },
    alerts: {
      waiting: { applications: 0, productReviews: 1, requests: 0, companyPauses: 0, kyc: 1, withdrawals: 1, stuckPayouts: 0 },
      attention: { dataLate: [], unansweredOver48h: 0, depositsConfirmingOver1h: 0, oldestWaiting: null, reserveLow: true, companiesBehind: 0, ledgerBalanced: true },
      reserveState: "low",
      ledgerBalanced: true,
    },
    feed: [{ id: "inv-1", at: "2026-12-10T13:10:00Z", kind: "invest", amountCents: 20000, title: "demo_investor invested in Tea Garden", detail: "High risk, 4h slot" }],
    ...overrides,
  };
}

export function makeTeam(overrides: Partial<TeamAdmin> = {}): TeamAdmin {
  const amina = { id: "inv_u_7a21", username: "amina90", fullName: "Amina Rahman" };
  return {
    id: "team_1",
    name: "Dhaka Tigers",
    slug: "dhaka-tigers",
    logoUrl: null,
    status: "active",
    memberCount: 1,
    leader: amina,
    waitingRequests: 1,
    openInvites: 0,
    currency: "USD",
    investedNowCents: 50000,
    createdAt: "2026-12-11T08:00:00Z",
    closedAt: null,
    lastEventAt: "2026-12-11T08:00:00Z",
    description: "Friends who invest together.",
    memberVisibility: "members",
    moderatorLimit: 1,
    members: [{ ...amina, role: "leader", status: "active", joinedAt: "2026-12-11T08:00:00Z", lastSeenAt: null, investedNowCents: 50000, runningCount: 1, investedTotalCents: 90000 }],
    open: [{ id: "join_1", kind: "request", investor: { id: "inv_2", username: "karim_01", fullName: "Karim" }, createdAt: "2026-12-11T09:00:00Z", expiresAt: "2026-12-12T09:00:00Z" }],
    recentInvestments: [{ id: "i_1", investor: amina, productName: "Tea", plan: "low_risk", status: "active", amountCents: 50000, createdAt: "2026-12-11T10:00:00Z" }],
    ...overrides,
  };
}
