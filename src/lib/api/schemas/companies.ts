import { array, boolean, integer, isoDateTime, nullable, object, oneOf, string, withDefault, type Decoder } from "@/lib/api/decode";
import { actor } from "@/lib/api/schemas/audit";
import type { Page } from "@/types/shared";
import type {
  Application,
  ApplicationDetail,
  CompanyAdmin,
  CompanyCreated,
  CompanyProfile,
  CompanyTrust,
  StoredFile,
  TeamMember,
  TrustCheck,
} from "@/types/companies";

/** Decoders for docs/admin/backend-docs/02-companies.md. */

/** A paged list (rule S13). `total` comes only where the endpoint says so. */
export function page<T>(item: Decoder<T>): Decoder<Page<T>> {
  const decode = object({ data: array(item), nextCursor: nullable(string) });
  return (input, path) => {
    const result = decode(input, path);
    if (!result.ok) return result;
    const { total, prevCursor, offset } = input as { total?: unknown; prevCursor?: unknown; offset?: unknown };
    const value: Page<T> = { ...result.value, total: typeof total === "number" && Number.isSafeInteger(total) ? total : null };
    // Lists that page by position also say where this page starts and how to go back.
    if (prevCursor !== undefined || offset !== undefined) {
      value.prevCursor = typeof prevCursor === "string" && prevCursor ? prevCursor : null;
      value.offset = typeof offset === "number" && Number.isSafeInteger(offset) && offset >= 0 ? offset : null;
    }
    return { ok: true, value };
  };
}

const applicationShape = {
  id: string,
  reference: string,
  status: oneOf(["received", "waiting_for_company", "approved", "rejected", "duplicate"] as const),
  company: object({
    name: string,
    country: string,
    registrationNumber: string,
    website: nullable(string),
    // A value the backend adds later shows as "other" rather than failing the screen.
    sector: oneOf(["agriculture", "education", "energy", "healthcare", "logistics", "manufacturing", "technology", "other"] as const, "other"),
    annualRevenueBand: oneOf(["under_1m", "1m_5m", "5m_20m", "over_20m"] as const),
    raiseBand: oneOf(["250k_1m", "1m_3m", "3m_5m", "over_5m"] as const),
  }),
  contact: object({ fullName: string, jobTitle: string, email: string, phone: string }),
  receivedAt: isoDateTime,
  decidedAt: nullable(isoDateTime),
  decidedBy: nullable(actor),
  infoRequest: nullable(object({ message: string, askedAt: isoDateTime, answeredAt: nullable(isoDateTime) })),
  rejectionReason: nullable(string),
  companyId: nullable(string),
  duplicateOfId: nullable(string),
};

export const application: Decoder<Application> = object(applicationShape);

export const applicationDetail: Decoder<ApplicationDetail> = object({
  ...applicationShape,
  duplicates: array(
    object({
      kind: oneOf(["application", "company"] as const),
      id: string,
      name: string,
      status: string,
      matchedOn: array(string),
    }),
  ),
});

const SOCIAL_NETWORKS = ["linkedin", "facebook", "instagram", "youtube", "x"] as const;
const TRUST_CHECK_IDS = ["registration", "tax", "address", "owner_identity", "bank_account", "financials", "site_visit"] as const;

/** Social links: only the known networks, each a string; anything else is dropped. */
const socialLinks: Decoder<CompanyTrust["socialLinks"]> = (input) => {
  const value: CompanyTrust["socialLinks"] = {};
  if (input && typeof input === "object" && !Array.isArray(input)) {
    for (const key of SOCIAL_NETWORKS) {
      const url = (input as Record<string, unknown>)[key];
      if (typeof url === "string" && url) value[key] = url;
    }
  }
  return { ok: true, value };
};

/** A check id the console doesn't know yet is dropped, so the screen still loads. */
const trustChecks: Decoder<TrustCheck[]> = (input) => ({
  ok: true,
  value: Array.isArray(input) ? input.filter((c): c is TrustCheck => (TRUST_CHECK_IDS as readonly unknown[]).includes(c)) : [],
});

/**
 * The trust profile (migration 0014). Every field has a default, so an API
 * that doesn't send them yet still loads the screen.
 */
const trustShape = {
  legalName: withDefault(nullable(string), null),
  tagline: withDefault(nullable(string), null),
  legalStructure: withDefault(nullable(oneOf(["private_limited", "public_limited", "partnership", "sole_proprietorship", "llp", "other"] as const, "other")), null),
  tradeLicenseNumber: withDefault(nullable(string), null),
  taxId: withDefault(nullable(string), null),
  address: withDefault(
    object({ line: nullable(string), city: nullable(string), postalCode: nullable(string), country: nullable(string) }),
    { line: null, city: null, postalCode: null, country: null },
  ),
  contactEmail: withDefault(nullable(string), null),
  contactPhone: withDefault(nullable(string), null),
  socialLinks,
  leaders: withDefault(array(object({ name: string, role: string, linkedinUrl: nullable(string) })), []),
  certifications: withDefault(array(string), []),
  annualRevenueCents: withDefault(nullable(integer), null),
  auditor: withDefault(nullable(string), null),
  bankName: withDefault(nullable(string), null),
  trustChecks,
};

const profileShape = {
  id: string,
  slug: string,
  verified: boolean,
  name: string,
  logoFileId: nullable(string),
  logoUrl: nullable(string),
  category: nullable(string),
  countries: array(string),
  foundedYear: nullable(integer),
  employees: nullable(integer),
  about: nullable(string),
  salesChannels: array(string),
  valuationCents: nullable(integer),
  documents: array(object({ fileId: string, title: string })),
  registrationNumber: nullable(string),
  website: nullable(string),
  ...trustShape,
  productCount: integer,
  raisedCents: integer,
  createdAt: isoDateTime,
};

export const companyProfile: Decoder<CompanyProfile> = object(profileShape);

export const companyAdmin: Decoder<CompanyAdmin> = object({
  ...profileShape,
  status: oneOf(["active", "suspended"] as const),
  applicationId: nullable(string),
  suspendedAt: nullable(isoDateTime),
  suspensionReason: nullable(string),
});

export const companyCreated: Decoder<CompanyCreated> = object({
  company: companyAdmin,
  invite: object({ email: string, expiresAt: isoDateTime }),
});

export const teamMember: Decoder<TeamMember> = object({
  userId: string,
  name: string,
  email: string,
  role: oneOf(["owner", "member"] as const),
  status: oneOf(["invited", "active", "suspended"] as const),
  lastSignInAt: nullable(isoDateTime),
  invitedAt: isoDateTime,
});

export const storedFile: Decoder<StoredFile> = object({
  id: string,
  purpose: oneOf(["logo", "product_image", "document"] as const),
  name: string,
  sizeBytes: integer,
  contentType: string,
  url: string,
  createdAt: isoDateTime,
});

/** A30 may answer a bare array or a page; both become the list. */
export const teamList: Decoder<TeamMember[]> = (input, path) => {
  if (Array.isArray(input)) return array(teamMember)(input, path);
  const res = page(teamMember)(input, path);
  return res.ok ? { ok: true, value: res.value.data } : res;
};
