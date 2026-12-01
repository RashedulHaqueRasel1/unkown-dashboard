import type { BadgeTone } from "@/components/ui";
import type { ApplicationStatus, TeamMember } from "@/types/companies";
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
