import type { AuditEntry } from "@/types/audit";
import type { AuthenticatorSetup, Invite, LoginChallenge, StaffSession, StaffUser } from "@/types/auth";
import type { Application, ApplicationDetail, CompanyAdmin, CompanyProfile, StoredFile, TeamMember } from "@/types/companies";
import type { Campaign, ChangeRequest, ProductAdmin } from "@/types/products";
import type { Emergency } from "@/types/settings";
import type { ApiError } from "@/types/shared";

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
