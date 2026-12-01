"use client";

import type { ReactNode } from "react";
import { categoryOptions } from "@/lib/companies/labels";
import { ABOUT_MAX, type ProfileInput } from "@/lib/companies/profile";
import { countries } from "@/lib/utils/countries";
import { humanize } from "@/lib/utils/format";
import { Field, Select, TextArea, TextInput, errorProps } from "@/components/ui";

/**
 * The company details investors see on its page (CompanyProfile): used by the
 * company's own profile screen and by the admin's "Add a company" form.
 */
export function ProfileFields({
  values,
  set,
  errors,
  onToggleCountry,
  extra,
}: {
  values: ProfileInput;
  set: <K extends keyof ProfileInput>(key: K) => (value: ProfileInput[K]) => void;
  errors: Record<string, string>;
  onToggleCountry: (code: string) => void;
  extra?: ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      <Field id="profile-name" label="Company name" error={errors.name} className="md:col-span-2">
        <TextInput id="profile-name" value={values.name} onChange={(e) => set("name")(e.target.value)} {...errorProps("profile-name", errors.name)} />
      </Field>
      {extra}
      <Field id="profile-website" label="Website (optional)" error={errors.website}>
        <TextInput id="profile-website" type="url" inputMode="url" placeholder="https://" value={values.website} onChange={(e) => set("website")(e.target.value)} {...errorProps("profile-website", errors.website)} />
      </Field>
      <Field id="profile-category" label="Category (optional)" hint="What it sells." error={errors.category}>
        <Select id="profile-category" value={values.category} onChange={(e) => set("category")(e.target.value)} {...errorProps("profile-category", errors.category)}>
          <option value="">Not set</option>
          {categoryOptions(values.category, humanize).map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="profile-founded" label="Year founded (optional)" error={errors.foundedYear}>
        <TextInput id="profile-founded" inputMode="numeric" value={values.foundedYear} onChange={(e) => set("foundedYear")(e.target.value)} className="tabular" {...errorProps("profile-founded", errors.foundedYear)} />
      </Field>
      <Field id="profile-employees" label="Employees (optional)" error={errors.employees}>
        <TextInput id="profile-employees" inputMode="numeric" value={values.employees} onChange={(e) => set("employees")(e.target.value)} className="tabular" {...errorProps("profile-employees", errors.employees)} />
      </Field>
      <Field id="profile-valuation" label="Valuation (optional)" error={errors.valuation} hint="In US dollars.">
        <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-ink-500">$</span>
        <TextInput id="profile-valuation" inputMode="decimal" value={values.valuation} onChange={(e) => set("valuation")(e.target.value)} className="pl-8 tabular" {...errorProps("profile-valuation", errors.valuation)} />
      </Field>
      <Field id="profile-channels" label="Where it sells (optional)" hint="One per line, e.g. Retail shops." error={errors.salesChannels}>
        <TextArea id="profile-channels" rows={3} value={values.salesChannels} onChange={(e) => set("salesChannels")(e.target.value)} />
      </Field>
      <Field id="profile-about" label="About the company (optional)" hint={`${values.about.length.toLocaleString("en-US")} of ${ABOUT_MAX.toLocaleString("en-US")} characters.`} error={errors.about} className="md:col-span-2">
        <TextArea id="profile-about" rows={5} value={values.about} onChange={(e) => set("about")(e.target.value)} {...errorProps("profile-about", errors.about)} />
      </Field>
      <fieldset className="md:col-span-2">
        <legend className="text-[13px] font-medium text-ink-900">Countries it works in (optional)</legend>
        <div className="mt-2 grid grid-cols-1 gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
          {countries.map((c) => (
            <label key={c.code} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-ink-700">
              <input type="checkbox" className="size-5 accent-pine-900" checked={values.countries.includes(c.code)} onChange={() => onToggleCountry(c.code)} />
              {c.name}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
