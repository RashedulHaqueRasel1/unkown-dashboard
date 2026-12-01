import { array, boolean, integer, isoDateTime, nullable, object, oneOf, string, type Decoder } from "@/lib/api/decode";
import { actor } from "@/lib/api/schemas/audit";
import type { Page } from "@/types/shared";
import type {
  Application,
  ApplicationDetail,
  CompanyAdmin,
  CompanyCreated,
  CompanyProfile,
  StoredFile,
  TeamMember,
} from "@/types/companies";

/** Decoders for docs/admin/backend-docs/02-companies.md. */

/** A paged list (rule S13). `total` comes only where the endpoint says so. */
export function page<T>(item: Decoder<T>): Decoder<Page<T>> {
  const decode = object({ data: array(item), nextCursor: nullable(string) });
  return (input, path) => {
    const result = decode(input, path);
    if (!result.ok) return result;
    const total = (input as { total?: unknown }).total;
    return { ok: true, value: { ...result.value, total: typeof total === "number" && Number.isSafeInteger(total) ? total : null } };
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
