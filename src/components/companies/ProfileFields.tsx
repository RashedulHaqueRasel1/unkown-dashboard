"use client";

import type { ReactNode } from "react";
import { LEGAL_STRUCTURES, TRUST_CHECKS, categoryOptions } from "@/lib/companies/labels";
import { ABOUT_MAX, LEADERS_MAX, SOCIAL_NETWORKS, TAGLINE_MAX, type ProfileEditors, type ProfileInput } from "@/lib/companies/profile";
import { cn } from "@/lib/utils/cn";
import { countries } from "@/lib/utils/countries";
import { humanize } from "@/lib/utils/format";
import { Button, Field, Icon, Select, TextArea, TextInput, errorProps, type IconName } from "@/components/ui";
import type { TrustCheck } from "@/types/companies";

/**
 * The company details investors see on its page (CompanyProfile), split into
 * the sections a real company profile has: who it is, its legal identity,
 * where to reach it, the business, and who runs it. Used by the company's own
 * profile screen and by the admin's "Add a company" form.
 */

type Setter = <K extends keyof ProfileInput>(key: K) => (value: ProfileInput[K]) => void;

export type SectionProps = {
  values: ProfileInput;
  set: Setter;
  errors: Record<string, string>;
  editors: ProfileEditors;
};

/** A numbered card on the form, with an anchor for the section list beside it. */
export function FormSection({
  id,
  step,
  icon,
  title,
  description,
  badge,
  children,
}: {
  id: string;
  step?: number;
  icon: IconName;
  title: string;
  description: string;
  badge?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="card scroll-mt-24 overflow-hidden">
      <header className="flex items-start gap-4 border-b border-mist-200 bg-mist-50/60 px-5 py-4 sm:px-6">
        <span className="relative flex size-11 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-900" aria-hidden="true">
          <Icon name={icon} className="size-5" />
          {step !== undefined && (
            <span className="tabular absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-navy-900 text-[11px] font-semibold text-white">{step}</span>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 id={`${id}-title`} className="text-lg font-bold">
              {title}
            </h2>
            {badge}
          </div>
          <p className="mt-0.5 text-sm text-ink-500">{description}</p>
        </div>
      </header>
      <div className="px-5 py-5 sm:px-6 sm:py-6">{children}</div>
    </section>
  );
}

/** A small pill beside a section title: "Private", "Admin only". */
export function SectionBadge({ tone = "neutral", icon, children }: { tone?: "neutral" | "private" | "admin"; icon?: IconName; children: ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        tone === "neutral" && "bg-mist-100 text-ink-700",
        tone === "private" && "bg-caution-50 text-caution-700",
        tone === "admin" && "bg-navy-900 text-white",
      )}
    >
      {icon && <Icon name={icon} className="size-3.5" />}
      {children}
    </span>
  );
}

const counter = (value: string, max: number) => `${value.length.toLocaleString("en-US")} / ${max.toLocaleString("en-US")}`;

/** Name, legal name, tagline, what it sells, legal form, founding year and website. */
export function BasicsFields({ values, set, errors, extra }: Omit<SectionProps, "editors"> & { extra?: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      <Field id="profile-name" label="Brand name" hint="The name investors know it by." error={errors.name}>
        <TextInput id="profile-name" value={values.name} placeholder="Dhaka Tea Co" onChange={(e) => set("name")(e.target.value)} {...errorProps("profile-name", errors.name)} />
      </Field>
      <Field id="profile-legal-name" label="Registered legal name" hint="Exactly as on the registration certificate." error={errors.legalName}>
        <TextInput id="profile-legal-name" value={values.legalName} placeholder="Dhaka Tea Company Limited" onChange={(e) => set("legalName")(e.target.value)} {...errorProps("profile-legal-name", errors.legalName)} />
      </Field>
      <Field
        id="profile-tagline"
        label="Tagline"
        aside={<span className={cn("tabular text-xs", values.tagline.length > TAGLINE_MAX ? "text-danger-700" : "text-ink-400")}>{counter(values.tagline, TAGLINE_MAX)}</span>}
        hint="One line on what it does. Shown under the name."
        error={errors.tagline}
        className="md:col-span-2"
      >
        <TextInput id="profile-tagline" value={values.tagline} placeholder="Premium black tea, grown and packed in Sylhet." onChange={(e) => set("tagline")(e.target.value)} {...errorProps("profile-tagline", errors.tagline)} />
      </Field>
      <Field id="profile-category" label="Category" hint="What it sells." error={errors.category}>
        <Select id="profile-category" value={values.category} onChange={(e) => set("category")(e.target.value)} {...errorProps("profile-category", errors.category)}>
          <option value="">Choose a category</option>
          {categoryOptions(values.category, humanize).map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="profile-structure" label="Legal structure" error={errors.legalStructure}>
        <Select id="profile-structure" value={values.legalStructure} onChange={(e) => set("legalStructure")(e.target.value)} {...errorProps("profile-structure", errors.legalStructure)}>
          <option value="">Not set</option>
          {LEGAL_STRUCTURES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="profile-founded" label="Year founded" error={errors.foundedYear}>
        <TextInput id="profile-founded" inputMode="numeric" placeholder="2018" value={values.foundedYear} onChange={(e) => set("foundedYear")(e.target.value)} className="tabular" {...errorProps("profile-founded", errors.foundedYear)} />
      </Field>
      <Field id="profile-website" label="Website" error={errors.website}>
        <TextInput id="profile-website" type="url" inputMode="url" placeholder="https://" value={values.website} onChange={(e) => set("website")(e.target.value)} {...errorProps("profile-website", errors.website)} />
      </Field>
      {extra}
    </div>
  );
}

/** Registration, trade license and tax number. The tax number stays private. */
export function LegalFields({ values, set, errors, registration }: Omit<SectionProps, "editors"> & { registration?: ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      {registration}
      <Field id="profile-trade-license" label="Trade license number" error={errors.tradeLicenseNumber}>
        <TextInput id="profile-trade-license" value={values.tradeLicenseNumber} placeholder="TRAD/DNCC/012345/2024" onChange={(e) => set("tradeLicenseNumber")(e.target.value)} className="tabular" {...errorProps("profile-trade-license", errors.tradeLicenseNumber)} />
      </Field>
      <Field
        id="profile-tax-id"
        label="Tax ID (TIN, BIN or VAT)"
        aside={
          <span className="inline-flex items-center gap-1 text-xs font-medium text-caution-700">
            <Icon name="lock" className="size-3.5" />
            Private
          </span>
        }
        hint="Never shown to investors. They see a “Tax registration checked” tick once an admin checks it."
        error={errors.taxId}
      >
        <TextInput id="profile-tax-id" value={values.taxId} autoComplete="off" onChange={(e) => set("taxId")(e.target.value)} className="tabular" {...errorProps("profile-tax-id", errors.taxId)} />
      </Field>
    </div>
  );
}

/** The head office, a public email and phone, and its pages online. */
export function ContactFields({ values, set, errors, editors }: SectionProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Field id="profile-address" label="Street address" error={errors["address.line"]} className="md:col-span-2">
          <TextInput id="profile-address" value={values.addressLine} placeholder="House 12, Road 5, Gulshan 1" autoComplete="street-address" onChange={(e) => set("addressLine")(e.target.value)} {...errorProps("profile-address", errors["address.line"])} />
        </Field>
        <Field id="profile-city" label="City" error={errors["address.city"]}>
          <TextInput id="profile-city" value={values.city} placeholder="Dhaka" autoComplete="address-level2" onChange={(e) => set("city")(e.target.value)} {...errorProps("profile-city", errors["address.city"])} />
        </Field>
        <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3">
          <Field id="profile-postal" label="Postal code" error={errors["address.postalCode"]}>
            <TextInput id="profile-postal" value={values.postalCode} placeholder="1212" autoComplete="postal-code" onChange={(e) => set("postalCode")(e.target.value)} className="tabular" {...errorProps("profile-postal", errors["address.postalCode"])} />
          </Field>
          <Field id="profile-hq-country" label="Country" error={errors["address.country"]}>
            <Select id="profile-hq-country" value={values.hqCountry} onChange={(e) => set("hqCountry")(e.target.value)} {...errorProps("profile-hq-country", errors["address.country"])}>
              <option value="">Choose</option>
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field id="profile-email" label="Public email" hint="For investors' questions, e.g. investors@company.com." error={errors.contactEmail}>
          <TextInput id="profile-email" type="email" inputMode="email" value={values.contactEmail} placeholder="hello@company.com" onChange={(e) => set("contactEmail")(e.target.value)} {...errorProps("profile-email", errors.contactEmail)} />
        </Field>
        <Field id="profile-phone" label="Public phone" hint="With the country code." error={errors.contactPhone}>
          <TextInput id="profile-phone" type="tel" inputMode="tel" value={values.contactPhone} placeholder="+880 1712 345678" onChange={(e) => set("contactPhone")(e.target.value)} className="tabular" {...errorProps("profile-phone", errors.contactPhone)} />
        </Field>
      </div>

      <fieldset>
        <legend className="label-caps text-ink-400">Social pages</legend>
        <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
          {SOCIAL_NETWORKS.map((n) => {
            const id = `profile-social-${n.value}`;
            const error = errors[`socialLinks.${n.value}`];
            return (
              <Field key={n.value} id={id} label={n.label} error={error}>
                <TextInput id={id} type="url" inputMode="url" value={values.socialLinks[n.value]} placeholder={n.placeholder} onChange={(e) => editors.setSocial(n.value, e.target.value)} {...errorProps(id, error)} />
              </Field>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}

/** About, size, money, where it sells, proof (certifications, auditor, bank) and countries. */
export function BusinessFields({ values, set, errors, editors }: SectionProps) {
  return (
    <div className="flex flex-col gap-6">
      <Field
        id="profile-about"
        label="About the company"
        aside={<span className={cn("tabular text-xs", values.about.length > ABOUT_MAX ? "text-danger-700" : "text-ink-400")}>{counter(values.about, ABOUT_MAX)}</span>}
        hint="What it makes, who buys it, and why it's growing. Plain words; investors read this first."
        error={errors.about}
      >
        <TextArea id="profile-about" rows={6} value={values.about} onChange={(e) => set("about")(e.target.value)} {...errorProps("profile-about", errors.about)} />
      </Field>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <Field id="profile-employees" label="Employees" error={errors.employees}>
          <TextInput id="profile-employees" inputMode="numeric" placeholder="85" value={values.employees} onChange={(e) => set("employees")(e.target.value)} className="tabular" {...errorProps("profile-employees", errors.employees)} />
        </Field>
        <Field id="profile-revenue" label="Last year's revenue" hint="As the company reports it, in US dollars." error={errors.annualRevenue}>
          <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-500">$</span>
          <TextInput id="profile-revenue" inputMode="decimal" placeholder="1,250,000" value={values.annualRevenue} onChange={(e) => set("annualRevenue")(e.target.value)} className="pl-8 tabular" {...errorProps("profile-revenue", errors.annualRevenue)} />
        </Field>
        <Field id="profile-valuation" label="Valuation" hint="In US dollars." error={errors.valuation}>
          <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-500">$</span>
          <TextInput id="profile-valuation" inputMode="decimal" placeholder="4,200,000" value={values.valuation} onChange={(e) => set("valuation")(e.target.value)} className="pl-8 tabular" {...errorProps("profile-valuation", errors.valuation)} />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <Field id="profile-channels" label="Where it sells" hint="One per line, e.g. Retail shops." error={errors.salesChannels}>
          <TextArea id="profile-channels" rows={3} value={values.salesChannels} onChange={(e) => set("salesChannels")(e.target.value)} />
        </Field>
        <Field id="profile-certifications" label="Certifications and awards" hint="One per line, e.g. ISO 9001, BSTI, Halal." error={errors.certifications}>
          <TextArea id="profile-certifications" rows={3} value={values.certifications} onChange={(e) => set("certifications")(e.target.value)} />
        </Field>
        <Field id="profile-auditor" label="Auditor" hint="The firm that audits its accounts." error={errors.auditor}>
          <TextInput id="profile-auditor" value={values.auditor} placeholder="Rahman Rahman Huq" onChange={(e) => set("auditor")(e.target.value)} {...errorProps("profile-auditor", errors.auditor)} />
        </Field>
        <Field id="profile-bank" label="Main bank" hint="Where the business account is." error={errors.bankName}>
          <TextInput id="profile-bank" value={values.bankName} placeholder="BRAC Bank" onChange={(e) => set("bankName")(e.target.value)} {...errorProps("profile-bank", errors.bankName)} />
        </Field>
      </div>

      <fieldset>
        <legend className="label-caps text-ink-400">
          Countries it works in <span className="tabular normal-case">({values.countries.length} chosen)</span>
        </legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {countries.map((c) => {
            const on = values.countries.includes(c.code);
            return (
              <label
                key={c.code}
                className={cn(
                  "inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border px-3 text-sm transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-navy-300",
                  on ? "border-navy-900 bg-navy-900 text-white" : "border-mist-300 bg-surface text-ink-700 hover:border-navy-300",
                )}
              >
                <input type="checkbox" className="sr-only" checked={on} onChange={() => editors.toggleCountry(c.code)} />
                {on && <Icon name="check" className="size-4" />}
                {c.name}
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}

/** The people who run the company: investors back people as much as products. */
export function LeadersFields({ values, errors, editors }: Omit<SectionProps, "set">) {
  return (
    <div className="flex flex-col gap-4">
      {values.leaders.length === 0 && (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-mist-300 bg-mist-50 px-4 py-8 text-center">
          <span className="flex size-11 items-center justify-center rounded-xl bg-green-50 text-green-700" aria-hidden="true">
            <Icon name="users" className="size-5" />
          </span>
          <p className="font-semibold text-ink-900">No one added yet</p>
          <p className="max-w-sm text-sm text-ink-500">Add the founder, managing director and anyone else investors should know. Pages with named leaders earn more trust.</p>
        </div>
      )}
      {values.leaders.map((l, i) => {
        const id = (key: string) => `profile-leader-${i}-${key}`;
        const err = (key: string) => errors[`leaders.${i}.${key}`];
        return (
          <div key={i} className="rounded-2xl border border-mist-200 bg-mist-50/50 p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-sm font-semibold text-ink-900">
                <span className="flex size-8 items-center justify-center rounded-lg bg-navy-900 text-xs text-white" aria-hidden="true">
                  {l.name.trim() ? l.name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") : i + 1}
                </span>
                {l.name.trim() || `Person ${i + 1}`}
              </span>
              <Button tone="quiet" onClick={() => editors.removeLeader(i)} aria-label={`Remove ${l.name.trim() || `person ${i + 1}`}`}>
                <Icon name="x" className="size-4" />
                Remove
              </Button>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Field id={id("name")} label="Name" error={err("name")}>
                <TextInput id={id("name")} value={l.name} placeholder="Nadia Rahman" onChange={(e) => editors.setLeader(i, "name", e.target.value)} {...errorProps(id("name"), err("name"))} />
              </Field>
              <Field id={id("role")} label="Role" error={err("role")}>
                <TextInput id={id("role")} value={l.role} placeholder="Managing Director" onChange={(e) => editors.setLeader(i, "role", e.target.value)} {...errorProps(id("role"), err("role"))} />
              </Field>
              <Field id={id("linkedin")} label="LinkedIn (optional)" error={err("linkedinUrl")}>
                <TextInput id={id("linkedin")} type="url" inputMode="url" value={l.linkedinUrl} placeholder="https://linkedin.com/in/…" onChange={(e) => editors.setLeader(i, "linkedinUrl", e.target.value)} {...errorProps(id("linkedin"), err("linkedinUrl"))} />
              </Field>
            </div>
          </div>
        );
      })}
      {errors.leaders && <p className="text-[13px] font-medium text-danger-700">{errors.leaders}</p>}
      {values.leaders.length < LEADERS_MAX && (
        <div>
          <Button onClick={editors.addLeader}>
            <Icon name="plus" className="size-4" />
            Add a person
          </Button>
        </div>
      )}
    </div>
  );
}

/** The admin's checks: each becomes a tick investors see. Read-only for the company. */
export function TrustChecksField({ checked, onToggle, readOnly }: { checked: TrustCheck[]; onToggle?: (check: TrustCheck) => void; readOnly?: boolean }) {
  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {TRUST_CHECKS.map((c) => {
        const on = checked.includes(c.value);
        return (
          <li key={c.value}>
            <label
              className={cn(
                "flex h-full items-start gap-3 rounded-2xl border p-4 transition-colors",
                on ? "border-green-700/30 bg-green-50" : "border-mist-200 bg-surface",
                readOnly ? "cursor-default" : "cursor-pointer hover:border-navy-300",
              )}
            >
              <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-green-700" checked={on} disabled={readOnly} onChange={() => onToggle?.(c.value)} />
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-ink-900">{c.label}</span>
                <span className="mt-0.5 block text-xs text-ink-500">{c.hint}</span>
              </span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}
