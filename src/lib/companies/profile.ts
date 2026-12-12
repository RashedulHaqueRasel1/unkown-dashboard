import { parseDollarsToCents } from "@/lib/utils/format";
import { isEmail } from "@/lib/utils/validation";
import type { CompanyProfile, LegalStructure, ProfileChanges, SocialNetwork } from "@/types/companies";

/**
 * The company profile form (A28, and A23 for a new company): what people type,
 * checked and turned into the API's fields. Pure, so the form hook and the
 * server action share one set of rules.
 */

/** A leader as typed: every field text until it is sent. */
export type LeaderInput = { name: string; role: string; linkedinUrl: string };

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
  // Trust profile
  legalName: string;
  tagline: string;
  legalStructure: string;
  tradeLicenseNumber: string;
  taxId: string;
  addressLine: string;
  city: string;
  postalCode: string;
  hqCountry: string;
  contactEmail: string;
  contactPhone: string;
  socialLinks: Record<SocialNetwork, string>;
  leaders: LeaderInput[];
  /** One per line. */
  certifications: string;
  /** Last year's revenue in dollars, as the company reports it. */
  annualRevenue: string;
  auditor: string;
  bankName: string;
};

export const ABOUT_MAX = 2000;
export const TAGLINE_MAX = 140;
export const LEADERS_MAX = 12;

export const SOCIAL_NETWORKS: { value: SocialNetwork; label: string; placeholder: string }[] = [
  { value: "linkedin", label: "LinkedIn", placeholder: "https://linkedin.com/company/…" },
  { value: "facebook", label: "Facebook", placeholder: "https://facebook.com/…" },
  { value: "instagram", label: "Instagram", placeholder: "https://instagram.com/…" },
  { value: "youtube", label: "YouTube", placeholder: "https://youtube.com/@…" },
  { value: "x", label: "X (Twitter)", placeholder: "https://x.com/…" },
];

const LEGAL_STRUCTURE_IDS: LegalStructure[] = ["private_limited", "public_limited", "partnership", "sole_proprietorship", "llp", "other"];

const emptySocials = (): Record<SocialNetwork, string> => ({ linkedin: "", facebook: "", instagram: "", youtube: "", x: "" });

export const emptyLeader = (): LeaderInput => ({ name: "", role: "", linkedinUrl: "" });

const centsToDollars = (cents: number | null) => (cents === null ? "" : String(cents / 100));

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
    valuation: centsToDollars(profile.valuationCents),
    website: profile.website ?? "",
    logoFileId: profile.logoFileId,
    documents: profile.documents,
    legalName: profile.legalName ?? "",
    tagline: profile.tagline ?? "",
    legalStructure: profile.legalStructure ?? "",
    tradeLicenseNumber: profile.tradeLicenseNumber ?? "",
    taxId: profile.taxId ?? "",
    addressLine: profile.address.line ?? "",
    city: profile.address.city ?? "",
    postalCode: profile.address.postalCode ?? "",
    hqCountry: profile.address.country ?? "",
    contactEmail: profile.contactEmail ?? "",
    contactPhone: profile.contactPhone ?? "",
    socialLinks: { ...emptySocials(), ...profile.socialLinks },
    leaders: profile.leaders.map((l) => ({ name: l.name, role: l.role, linkedinUrl: l.linkedinUrl ?? "" })),
    certifications: profile.certifications.join("\n"),
    annualRevenue: centsToDollars(profile.annualRevenueCents),
    auditor: profile.auditor ?? "",
    bankName: profile.bankName ?? "",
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
  legalName: "",
  tagline: "",
  legalStructure: "",
  tradeLicenseNumber: "",
  taxId: "",
  addressLine: "",
  city: "",
  postalCode: "",
  hqCountry: "",
  contactEmail: "",
  contactPhone: "",
  socialLinks: emptySocials(),
  leaders: [],
  certifications: "",
  annualRevenue: "",
  auditor: "",
  bankName: "",
});

const wholeNumber = (text: string) => (/^\d+$/.test(text.trim()) ? Number(text.trim()) : NaN);
const isWebAddress = (text: string) => /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(text);
const WEB_ERROR = "Enter the full address, starting with https://";
const isBlankLeader = (l: LeaderInput) => !l.name.trim() && !l.role.trim() && !l.linkedinUrl.trim();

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
  if (input.annualRevenue?.trim() && parseDollarsToCents(input.annualRevenue) === null) fields.annualRevenue = "Enter an amount in dollars, like 1,250,000.";
  if ((input.about?.length ?? 0) > ABOUT_MAX) fields.about = `Keep this under ${ABOUT_MAX.toLocaleString("en-US")} characters.`;
  if ((input.tagline?.trim().length ?? 0) > TAGLINE_MAX) fields.tagline = `Keep this under ${TAGLINE_MAX} characters.`;
  const website = input.website?.trim();
  if (website && !isWebAddress(website)) fields.website = WEB_ERROR;

  if (input.legalStructure && !LEGAL_STRUCTURE_IDS.includes(input.legalStructure as LegalStructure)) fields.legalStructure = "Choose a legal structure.";
  const email = input.contactEmail?.trim();
  if (email && !isEmail(email)) fields.contactEmail = "Enter an email address, like hello@company.com.";
  const phone = input.contactPhone?.trim();
  if (phone && !/^\+?[0-9][0-9 ()-]{6,19}$/.test(phone)) fields.contactPhone = "Enter the number with its country code, like +8801712345678.";

  for (const [network, url] of Object.entries(input.socialLinks ?? {})) {
    if (url.trim() && !isWebAddress(url.trim())) fields[`socialLinks.${network}`] = WEB_ERROR;
  }
  (input.leaders ?? []).forEach((l, i) => {
    if (isBlankLeader(l)) return;
    if (!l.name.trim()) fields[`leaders.${i}.name`] = "Enter their name.";
    if (!l.role.trim()) fields[`leaders.${i}.role`] = "Enter their role, like Managing Director.";
    if (l.linkedinUrl.trim() && !isWebAddress(l.linkedinUrl.trim())) fields[`leaders.${i}.linkedinUrl`] = WEB_ERROR;
  });
  if ((input.leaders?.length ?? 0) > LEADERS_MAX) fields.leaders = `Add up to ${LEADERS_MAX} people.`;
  return fields;
}

const lines = (value: string) =>
  value
    .split(/\r?\n|,/)
    .map((s) => s.trim())
    .filter(Boolean);

/** The API's fields from a valid form. Empty optional fields are sent as null (rule: never omitted). */
export function toProfileChanges(input: ProfileInput): ProfileChanges {
  const text = (value: string) => value.trim() || null;
  const dollars = (value: string) => (value.trim() ? parseDollarsToCents(value) : null);
  return {
    name: input.name.trim(),
    category: text(input.category),
    countries: input.countries,
    foundedYear: input.foundedYear.trim() ? Number(input.foundedYear.trim()) : null,
    employees: input.employees.trim() ? Number(input.employees.trim()) : null,
    about: text(input.about),
    salesChannels: lines(input.salesChannels),
    valuationCents: dollars(input.valuation),
    website: text(input.website),
    logoFileId: input.logoFileId,
    documents: input.documents,
    legalName: text(input.legalName),
    tagline: text(input.tagline),
    legalStructure: (text(input.legalStructure) as LegalStructure | null) ?? null,
    tradeLicenseNumber: text(input.tradeLicenseNumber),
    taxId: text(input.taxId),
    address: { line: text(input.addressLine), city: text(input.city), postalCode: text(input.postalCode), country: text(input.hqCountry) },
    contactEmail: input.contactEmail.trim().toLowerCase() || null,
    contactPhone: text(input.contactPhone),
    socialLinks: Object.fromEntries(Object.entries(input.socialLinks).flatMap(([k, v]) => (v.trim() ? [[k, v.trim()]] : []))),
    leaders: input.leaders.filter((l) => !isBlankLeader(l)).map((l) => ({ name: l.name.trim(), role: l.role.trim(), linkedinUrl: text(l.linkedinUrl) })),
    certifications: lines(input.certifications),
    annualRevenueCents: dollars(input.annualRevenue),
    auditor: text(input.auditor),
    bankName: text(input.bankName),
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

/** The parts of a profile investors look for before they trust a company, with how much each counts. */
const STRENGTH_ITEMS: { key: string; label: string; weight: number; done: (i: ProfileInput) => boolean }[] = [
  { key: "identity", label: "Legal name and structure", weight: 15, done: (i) => Boolean(i.legalName.trim() && i.legalStructure) },
  { key: "registration", label: "Trade license or tax ID", weight: 15, done: (i) => Boolean(i.tradeLicenseNumber.trim() || i.taxId.trim()) },
  { key: "about", label: "Tagline and about", weight: 15, done: (i) => Boolean(i.tagline.trim() && i.about.trim().length >= 80) },
  { key: "address", label: "Head office address", weight: 10, done: (i) => Boolean(i.addressLine.trim() && i.city.trim() && i.hqCountry) },
  { key: "contact", label: "Public email and phone", weight: 10, done: (i) => Boolean(i.contactEmail.trim() && i.contactPhone.trim()) },
  { key: "online", label: "Website or a social page", weight: 5, done: (i) => Boolean(i.website.trim() || Object.values(i.socialLinks).some((v) => v.trim())) },
  { key: "leaders", label: "Who runs it", weight: 15, done: (i) => i.leaders.some((l) => l.name.trim() && l.role.trim()) },
  { key: "numbers", label: "Founded, team size and revenue", weight: 10, done: (i) => Boolean(i.foundedYear.trim() && i.employees.trim() && i.annualRevenue.trim()) },
  { key: "proof", label: "Certifications, auditor or bank", weight: 5, done: (i) => Boolean(i.certifications.trim() || i.auditor.trim() || i.bankName.trim()) },
];

/**
 * How complete the profile is, out of 100, and what's still missing. The
 * console shows it beside the form so the admin or owner knows what makes
 * investors trust the page.
 */
export function profileStrength(input: ProfileInput) {
  const items = STRENGTH_ITEMS.map((s) => ({ key: s.key, label: s.label, done: s.done(input) }));
  const score = STRENGTH_ITEMS.reduce((sum, s, n) => sum + (items[n].done ? s.weight : 0), 0);
  const level = score >= 80 ? "strong" : score >= 50 ? "good" : "weak";
  return { score, level, items } as const;
}

type SetProfile = <K extends keyof ProfileInput>(key: K, value: ProfileInput[K]) => void;

/**
 * The list and nested-field editors the profile sections need (countries,
 * social links, leaders), built on a form's one setter. Shared by the owner's
 * profile form and the admin's "Add a company" form.
 */
export function profileEditors(values: ProfileInput, set: SetProfile) {
  return {
    toggleCountry: (code: string) =>
      set("countries", values.countries.includes(code) ? values.countries.filter((c) => c !== code) : [...values.countries, code]),
    setSocial: (network: SocialNetwork, url: string) => set("socialLinks", { ...values.socialLinks, [network]: url }),
    addLeader: () => {
      if (values.leaders.length < LEADERS_MAX) set("leaders", [...values.leaders, emptyLeader()]);
    },
    removeLeader: (index: number) => set("leaders", values.leaders.filter((_, i) => i !== index)),
    setLeader: (index: number, key: keyof LeaderInput, value: string) =>
      set("leaders", values.leaders.map((l, i) => (i === index ? { ...l, [key]: value } : l))),
  };
}

export type ProfileEditors = ReturnType<typeof profileEditors>;
