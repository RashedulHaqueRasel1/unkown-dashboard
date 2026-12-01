import { parseDollarsToCents } from "@/lib/utils/format";
import type { CompanyProfile, ProfileChanges } from "@/types/companies";

/**
 * The company profile form (A28, and A23 for a new company): what people type,
 * checked and turned into the API's fields. Pure, so the form hook and the
 * server action share one set of rules.
 */

/** The form's fields, as typed. Numbers and lists stay text until they are sent. */
export type ProfileInput = {
  name: string;
  category: string;
  countries: string[];
  foundedYear: string;
  employees: string;
  about: string;
  /** One per line. */
  salesChannels: string;
  /** In dollars, e.g. "4,200,000". */
  valuation: string;
  website: string;
  logoFileId: string | null;
  documents: { fileId: string; title: string }[];
};

export const ABOUT_MAX = 2000;

/** The form filled from a saved profile. */
export function profileToInput(profile: CompanyProfile): ProfileInput {
  return {
    name: profile.name,
    category: profile.category ?? "",
    countries: profile.countries,
    foundedYear: profile.foundedYear === null ? "" : String(profile.foundedYear),
    employees: profile.employees === null ? "" : String(profile.employees),
    about: profile.about ?? "",
    salesChannels: profile.salesChannels.join("\n"),
    valuation: profile.valuationCents === null ? "" : String(profile.valuationCents / 100),
    website: profile.website ?? "",
    logoFileId: profile.logoFileId,
    documents: profile.documents,
  };
}

export const emptyProfileInput = (): ProfileInput => ({
  name: "",
  category: "",
  countries: [],
  foundedYear: "",
  employees: "",
  about: "",
  salesChannels: "",
  valuation: "",
  website: "",
  logoFileId: null,
  documents: [],
});

const wholeNumber = (text: string) => (/^\d+$/.test(text.trim()) ? Number(text.trim()) : NaN);

/** Field messages for anything that can't be sent. An empty optional field is fine. */
export function profileErrors(input: Partial<ProfileInput> | null | undefined, now = new Date()): Record<string, string> {
  const fields: Record<string, string> = {};
  if (!input) return { name: "Enter the company's name." };
  if (input.name !== undefined && !input.name.trim()) fields.name = "Enter the company's name.";

  const year = input.foundedYear?.trim();
  if (year) {
    const n = wholeNumber(year);
    if (!(n >= 1800 && n <= now.getUTCFullYear())) fields.foundedYear = `Enter a year between 1800 and ${now.getUTCFullYear()}, like 2018.`;
  }
  const employees = input.employees?.trim();
  if (employees && !(wholeNumber(employees) >= 0)) fields.employees = "Enter a whole number, like 85.";
  if (input.valuation?.trim() && parseDollarsToCents(input.valuation) === null) fields.valuation = "Enter an amount in dollars, like 4,200,000.";
  if ((input.about?.length ?? 0) > ABOUT_MAX) fields.about = `Keep this under ${ABOUT_MAX.toLocaleString("en-US")} characters.`;
  const website = input.website?.trim();
  if (website && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(website)) fields.website = "Enter the full address, starting with https://";
  return fields;
}

/** The API's fields from a valid form. Empty optional fields are sent as null (rule: never omitted). */
export function toProfileChanges(input: ProfileInput): ProfileChanges {
  const text = (value: string) => value.trim() || null;
  return {
    name: input.name.trim(),
    category: text(input.category),
    countries: input.countries,
    foundedYear: input.foundedYear.trim() ? Number(input.foundedYear.trim()) : null,
    employees: input.employees.trim() ? Number(input.employees.trim()) : null,
    about: text(input.about),
    salesChannels: input.salesChannels
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter(Boolean),
    valuationCents: input.valuation.trim() ? parseDollarsToCents(input.valuation) : null,
    website: text(input.website),
    logoFileId: input.logoFileId,
    documents: input.documents,
  };
}

/** The first steps for a new company owner (flow F3): what is still to do. */
export function setupChecklist(profile: CompanyProfile, teamSize: number) {
  return [
    { key: "logo", label: "Add your logo", done: profile.logoFileId !== null, href: "/profile" },
    { key: "about", label: "Write about your company", done: Boolean(profile.about?.trim()), href: "/profile" },
    { key: "team", label: "Add a team member", done: teamSize > 1, href: "/team" },
    { key: "product", label: "Create your first product", done: profile.productCount > 0, href: "/products" },
  ];
}
