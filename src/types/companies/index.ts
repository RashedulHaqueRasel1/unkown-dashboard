import type { Actor } from "@/types/audit";
import type { CompanyStatus } from "@/types/auth";

/** Companies: applications, profile, files and team (docs/admin/backend-docs/02-companies.md). */

export type ApplicationStatus = "received" | "waiting_for_company" | "approved" | "rejected" | "duplicate";

export type Sector = "agriculture" | "education" | "energy" | "healthcare" | "logistics" | "manufacturing" | "technology" | "other";
export type RevenueBand = "under_1m" | "1m_5m" | "5m_20m" | "over_20m";
export type RaiseBand = "250k_1m" | "1m_3m" | "3m_5m" | "over_5m";

export type Application = {
  id: string;
  reference: string;
  status: ApplicationStatus;
  /** Exactly what the public form sent (investor endpoint 15). */
  company: {
    name: string;
    country: string;
    registrationNumber: string;
    website: string | null;
    sector: Sector;
    annualRevenueBand: RevenueBand;
    raiseBand: RaiseBand;
  };
  contact: { fullName: string; jobTitle: string; email: string; phone: string };
  receivedAt: string;
  decidedAt: string | null;
  decidedBy: Actor | null;
  infoRequest: { message: string; askedAt: string; answeredAt: string | null } | null;
  rejectionReason: string | null;
  companyId: string | null;
  duplicateOfId: string | null;
};

/** Another application or company with the same registration number, website domain or contact email. */
export type DuplicateMatch = { kind: "application" | "company"; id: string; name: string; status: string; matchedOn: string[] };

export type ApplicationDetail = Application & { duplicates: DuplicateMatch[] };

export type LegalStructure = "private_limited" | "public_limited" | "partnership" | "sole_proprietorship" | "llp" | "other";

/** What an admin has checked about a company; investors see each as a tick on its page. */
export type TrustCheck = "registration" | "tax" | "address" | "owner_identity" | "bank_account" | "financials" | "site_visit";

export type SocialNetwork = "linkedin" | "facebook" | "instagram" | "youtube" | "x";

export type Leader = { name: string; role: string; linkedinUrl: string | null };

export type CompanyAddress = { line: string | null; city: string | null; postalCode: string | null; country: string | null };

/** The trust profile: legal identity, where to reach it, who runs it, and what was checked. */
export type CompanyTrust = {
  legalName: string | null;
  tagline: string | null;
  legalStructure: LegalStructure | null;
  tradeLicenseNumber: string | null;
  /** Never shown to investors; they see the "tax" check instead. */
  taxId: string | null;
  address: CompanyAddress;
  contactEmail: string | null;
  contactPhone: string | null;
  socialLinks: Partial<Record<SocialNetwork, string>>;
  leaders: Leader[];
  certifications: string[];
  annualRevenueCents: number | null;
  auditor: string | null;
  bankName: string | null;
  /** Admin-only. */
  trustChecks: TrustCheck[];
};

/** What the company edits, and what investors see on its page. */
export type CompanyProfile = CompanyTrust & {
  id: string;
  slug: string;
  verified: boolean;
  name: string;
  logoFileId: string | null;
  logoUrl: string | null;
  category: string | null;
  countries: string[];
  foundedYear: number | null;
  employees: number | null;
  about: string | null;
  salesChannels: string[];
  valuationCents: number | null;
  documents: { fileId: string; title: string }[];
  registrationNumber: string | null;
  website: string | null;
  productCount: number;
  raisedCents: number;
  createdAt: string;
};

/** The admin's view adds status and where it came from. */
export type CompanyAdmin = CompanyProfile & {
  status: CompanyStatus;
  applicationId: string | null;
  suspendedAt: string | null;
  suspensionReason: string | null;
};

/** The fields an owner (and an admin) may change with A28 or A25. */
export type ProfileChanges = Partial<
  Pick<CompanyProfile, "name" | "logoFileId" | "category" | "countries" | "foundedYear" | "employees" | "about" | "salesChannels" | "valuationCents" | "documents" | "website">
> &
  Partial<Omit<CompanyTrust, "trustChecks">>;

/** Admin-only fields (A25). */
export type AdminCompanyChanges = Partial<Pick<CompanyProfile, "verified" | "slug" | "registrationNumber" | "trustChecks">>;

export type FilePurpose = "logo" | "product_image" | "document";

export type StoredFile = { id: string; purpose: FilePurpose; name: string; sizeBytes: number; contentType: string; url: string; createdAt: string };

export type TeamRole = "owner" | "member";

export type TeamMember = {
  userId: string;
  name: string;
  email: string;
  role: TeamRole;
  status: "invited" | "active" | "suspended";
  lastSignInAt: string | null;
  invitedAt: string;
};

/** A18 and A23: the new company and the owner's invite. */
export type CompanyCreated = { company: CompanyAdmin; invite: { email: string; expiresAt: string } };

/** The company an admin is acting as (flow F10). */
export type ActingAs = { id: string; name: string };
