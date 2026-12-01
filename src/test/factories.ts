import type { AuditEntry } from "@/types/audit";
import type { AuthenticatorSetup, Invite, LoginChallenge, StaffSession, StaffUser } from "@/types/auth";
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
