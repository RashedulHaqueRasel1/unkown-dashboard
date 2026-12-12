import type { BadgeTone } from "@/components/ui";
import type { ApplicationStatus, LegalStructure, TeamMember, TrustCheck } from "@/types/companies";
import type { CompanyStatus } from "@/types/auth";

/** Words and badge colours for company statuses. The words carry the meaning (plan, section 8). */

export const APPLICATION_STATUSES: { value: ApplicationStatus; label: string; tone: BadgeTone }[] = [
  { value: "received", label: "Waiting", tone: "caution" },
  { value: "waiting_for_company", label: "Waiting for company", tone: "neutral" },
  { value: "approved", label: "Approved", tone: "success" },
  { value: "rejected", label: "Rejected", tone: "danger" },
  { value: "duplicate", label: "Duplicate", tone: "neutral" },
];

export const applicationStatus = (status: ApplicationStatus) => APPLICATION_STATUSES.find((s) => s.value === status) ?? APPLICATION_STATUSES[0];

export const APPLICATION_SORTS = [
  { value: "receivedAt", label: "Oldest first" },
  { value: "-receivedAt", label: "Newest first" },
];

export const COMPANY_STATUSES: { value: CompanyStatus; label: string; tone: BadgeTone }[] = [
  { value: "active", label: "Active", tone: "live" },
  { value: "suspended", label: "Suspended", tone: "danger" },
];

export const companyStatus = (status: CompanyStatus) => COMPANY_STATUSES.find((s) => s.value === status) ?? COMPANY_STATUSES[0];

export const COMPANY_SORTS = [
  { value: "name", label: "Name A to Z" },
  { value: "-createdAt", label: "Newest first" },
  { value: "-raisedCents", label: "Most raised" },
];

export const memberStatus: Record<TeamMember["status"], { label: string; tone: BadgeTone }> = {
  invited: { label: "Invited", tone: "caution" },
  active: { label: "Active", tone: "live" },
  suspended: { label: "Suspended", tone: "danger" },
};

/**
 * What a company sells, as the ids the API stores ("food_and_drink", as in
 * docs/admin/backend-docs/02-companies.md). The backend docs don't fix the
 * list yet, so this is the console's; check it against the API when it lands.
 */
export const COMPANY_CATEGORIES: { value: string; label: string }[] = [
  { value: "agriculture", label: "Agriculture" },
  { value: "consumer_goods", label: "Consumer goods" },
  { value: "education", label: "Education" },
  { value: "energy", label: "Energy" },
  { value: "fashion", label: "Fashion" },
  { value: "food_and_drink", label: "Food and drink" },
  { value: "healthcare", label: "Healthcare" },
  { value: "logistics", label: "Logistics" },
  { value: "manufacturing", label: "Manufacturing" },
  { value: "real_estate", label: "Real estate" },
  { value: "technology", label: "Technology" },
  { value: "other", label: "Other" },
];

/**
 * The choices for the category field. A value saved before, that isn't in the
 * list, stays as a choice, so saving the form never drops it.
 */
export function categoryOptions(current: string, humanize: (id: string) => string): { value: string; label: string }[] {
  if (!current || COMPANY_CATEGORIES.some((c) => c.value === current)) return COMPANY_CATEGORIES;
  return [{ value: current, label: humanize(current) }, ...COMPANY_CATEGORIES];
}

/** An application waiting this many days shows in red (flow F2). */
export const APPLICATION_LATE_DAYS = 3;

/** The legal forms a company can take, as the API stores them. */
export const LEGAL_STRUCTURES: { value: LegalStructure; label: string }[] = [
  { value: "private_limited", label: "Private limited company" },
  { value: "public_limited", label: "Public limited company" },
  { value: "partnership", label: "Partnership" },
  { value: "sole_proprietorship", label: "Sole proprietorship" },
  { value: "llp", label: "Limited liability partnership" },
  { value: "other", label: "Other" },
];

export const legalStructureLabel = (value: string | null) => LEGAL_STRUCTURES.find((s) => s.value === value)?.label ?? null;

/**
 * What an admin checks before investors see a tick for it on the company
 * page (flow F3). Only admins set these; the owner sees them read-only.
 */
export const TRUST_CHECKS: { value: TrustCheck; label: string; hint: string }[] = [
  { value: "registration", label: "Company registration", hint: "Registration number and trade license match the registrar." },
  { value: "tax", label: "Tax registration", hint: "TIN, BIN or VAT number checked. Investors never see the number." },
  { value: "address", label: "Head office address", hint: "Address confirmed with a utility bill, lease or visit." },
  { value: "owner_identity", label: "Owner's identity", hint: "The owner's national ID or passport checked." },
  { value: "bank_account", label: "Business bank account", hint: "The account is in the company's own name." },
  { value: "financials", label: "Financial statements", hint: "Last year's accounts or bank statements reviewed." },
  { value: "site_visit", label: "Site visit", hint: "Someone from the team visited the office or factory." },
];
