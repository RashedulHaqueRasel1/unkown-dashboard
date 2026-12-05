/**
 * Staff sign-in and the signed-in staff user
 * (docs/admin/backend-docs/01-auth-roles-audit.md, A1 to A8).
 */

/** Which console the visitor is on: `adminzx.` is "admin", `company.` is "company". */
export type Portal = "admin" | "company";

export type StaffKind = "admin" | "company_user";
export type StaffStatus = "active" | "suspended" | "invited";
export type CompanyRole = "owner" | "member";
export type CompanyStatus = "active" | "suspended";
export type Environment = "production" | "test";

/** The company a company user belongs to. Admins have none. */
export type StaffCompany = { id: string; slug: string; name: string; status: CompanyStatus };

/** A5. `GET /staff/me`. */
export type StaffUser = {
  id: string;
  kind: StaffKind;
  name: string;
  email: string;
  status: StaffStatus;
  companyRole: CompanyRole | null;
  company: StaffCompany | null;
  /** `["*"]` for admins today; company users get their list (lib/permissions). */
  permissions: string[];
  lastSignInAt: string | null;
  createdAt: string;
  environment: Environment;
};

/** A1. The answer to a good email and password: ask for the authenticator code next. */
export type LoginChallenge = { challengeToken: string; method: "totp"; expiresAt: string };

/** A2 and A3. Kept in HttpOnly cookies by the server, never handed to the browser. */
export type StaffSession = {
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: string;
  user: StaffUser;
};

/** A6. How long the step-up code stays good. The token itself stays in an HttpOnly cookie. */
export type StepUp = { expiresAt: string };

/** A7. What the invite page shows. */
export type Invite = {
  email: string;
  name: string;
  kind: StaffKind;
  companyRole: CompanyRole | null;
  companyName: string | null;
  /** null for the first admin, made on the server rather than by a person. */
  invitedBy: string | null;
  expiresAt: string;
};

/** A8. The authenticator to add, and the challenge its first code answers (A2). */
export type AuthenticatorSetup = { challengeToken: string; totpSecret: string; otpauthUrl: string };

export type LoginInput = { email: string; password: string };
