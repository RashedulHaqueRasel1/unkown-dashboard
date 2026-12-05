import { array, isoDateTime, nullable, object, oneOf, string, type Decoder } from "@/lib/api/decode";
import type { AuthenticatorSetup, Invite, LoginChallenge, StaffSession, StaffUser, StepUp } from "@/types/auth";

/** Decoders for docs/admin/backend-docs/01-auth-roles-audit.md. */

const staffCompany = object({
  id: string,
  slug: string,
  name: string,
  status: oneOf(["active", "suspended"] as const),
});

export const staffUser: Decoder<StaffUser> = object({
  id: string,
  kind: oneOf(["admin", "company_user"] as const),
  name: string,
  email: string,
  status: oneOf(["active", "suspended", "invited"] as const),
  companyRole: nullable(oneOf(["owner", "member"] as const)),
  company: nullable(staffCompany),
  permissions: array(string),
  lastSignInAt: nullable(isoDateTime),
  createdAt: isoDateTime,
  // An unknown environment is treated as test, so the "Test environment" bar shows rather than hides.
  environment: oneOf(["production", "test"] as const, "test"),
});

export const loginChallenge: Decoder<LoginChallenge> = object({
  challengeToken: string,
  method: oneOf(["totp"] as const),
  expiresAt: isoDateTime,
});

export const staffSession: Decoder<StaffSession> = object({
  accessToken: string,
  refreshToken: string,
  accessExpiresAt: isoDateTime,
  user: staffUser,
});

/** A6 answers the token too; only the expiry leaves the server. */
export const stepUpGrant: Decoder<StepUp & { stepUpToken: string }> = object({
  stepUpToken: string,
  expiresAt: isoDateTime,
});

export const invite: Decoder<Invite> = object({
  email: string,
  name: string,
  kind: oneOf(["admin", "company_user"] as const),
  companyRole: nullable(oneOf(["owner", "member"] as const)),
  companyName: nullable(string),
  invitedBy: nullable(string),
  expiresAt: isoDateTime,
});

export const authenticatorSetup: Decoder<AuthenticatorSetup> = object({
  challengeToken: string,
  totpSecret: string,
  otpauthUrl: string,
});
