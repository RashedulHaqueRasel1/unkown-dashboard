"use client";

import { useCreateCompany } from "@/hooks/companies/useCompanyAdmin";
import { Button, ButtonLink, Checkbox, Field, FormError, Icon, Notice, TextArea, TextInput, errorProps, type IconName } from "@/components/ui";
import { CompanyPreviewCard, ProfileStrengthCard } from "./ProfileAside";
import { BasicsFields, BusinessFields, ContactFields, FormSection, LeadersFields, LegalFields, SectionBadge, TrustChecksField } from "./ProfileFields";

const SECTIONS: { id: string; label: string; icon: IconName }[] = [
  { id: "basics", label: "Basics", icon: "building" },
  { id: "legal", label: "Registration and tax", icon: "scale" },
  { id: "contact", label: "Head office and contact", icon: "pin" },
  { id: "business", label: "Business", icon: "chart" },
  { id: "leaders", label: "Leadership", icon: "users" },
  { id: "verification", label: "Verification", icon: "shield" },
  { id: "owner", label: "Owner and reason", icon: "mail" },
];

/** Which sections have a field error, so the list beside the form can point at them. */
const SECTION_FIELDS: Record<string, RegExp> = {
  basics: /^(name|legalName|tagline|category|legalStructure|foundedYear|website)$/,
  legal: /^(registrationNumber|tradeLicenseNumber|taxId)$/,
  contact: /^(address\.|contactEmail|contactPhone|socialLinks\.)/,
  business: /^(about|employees|annualRevenue|valuation|salesChannels|certifications|auditor|bankName|countries)/,
  leaders: /^leaders/,
  verification: /^(verified|trustChecks)/,
  owner: /^(ownerName|ownerEmail|reason)$/,
};

/**
 * Adding a company without an application (A23): for a company met in
 * person or by phone. Built like a real company profile (identity, legal,
 * contact, business, leadership), with what the admin has already checked.
 * The owner gets an invite; the reason goes in the audit log.
 */
export function NewCompanyForm() {
  const form = useCreateCompany();
  const e = form.fieldErrors;
  const withErrors = new Set(Object.keys(e).flatMap((key) => Object.entries(SECTION_FIELDS).flatMap(([section, re]) => (re.test(key) ? [section] : []))));

  const actions = (
    <>
      <Button type="submit" tone="primary" busy={form.pending} busyLabel="Adding…" className="w-full">
        <Icon name="plus" className="size-4" />
        Add company and invite owner
      </Button>
      <ButtonLink href="/companies" className="w-full">
        Cancel
      </ButtonLink>
    </>
  );

  return (
    <form onSubmit={form.submit} noValidate className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-6">
        {form.error && <FormError>{form.error}</FormError>}
        {withErrors.size > 0 && !form.error && (
          <FormError>
            Some details need fixing: {SECTIONS.filter((s) => withErrors.has(s.id)).map((s) => s.label).join(", ")}.
          </FormError>
        )}

        <FormSection id="basics" step={1} icon="building" title="Basics" description="Who the company is. The brand name and tagline sit at the top of its page.">
          <BasicsFields values={form.values} set={form.setProfile} errors={e} />
        </FormSection>

        <FormSection
          id="legal"
          step={2}
          icon="scale"
          title="Registration and tax"
          description="Proof the company legally exists. Check these against the certificate before you tick “Company registration” below."
        >
          <LegalFields
            values={form.values}
            set={form.setProfile}
            errors={e}
            registration={
              <Field id="new-registration" label="Registration number" hint="From the Registrar of Joint Stock Companies (RJSC) or the country's registrar." error={e.registrationNumber} className="md:col-span-2">
                <TextInput id="new-registration" value={form.values.registrationNumber} placeholder="C-118220" onChange={(ev) => form.set("registrationNumber")(ev.target.value)} className="tabular" {...errorProps("new-registration", e.registrationNumber)} />
              </Field>
            }
          />
        </FormSection>

        <FormSection id="contact" step={3} icon="pin" title="Head office and contact" description="A real address and a way to reach the company. Investors trust a company they can find.">
          <ContactFields values={form.values} set={form.setProfile} errors={e} editors={form.editors} />
        </FormSection>

        <FormSection id="business" step={4} icon="chart" title="Business" description="What it does, how big it is, and who vouches for its numbers.">
          <BusinessFields values={form.values} set={form.setProfile} errors={e} editors={form.editors} />
        </FormSection>

        <FormSection id="leaders" step={5} icon="users" title="Leadership" description="The founders and managers. Shown on the company page with their roles.">
          <LeadersFields values={form.values} errors={e} editors={form.editors} />
        </FormSection>

        <FormSection
          id="verification"
          step={6}
          icon="shield"
          title="Verification"
          description="Tick only what you have checked yourself. Each tick shows on the company page as “Checked by Unisonex”."
          badge={<SectionBadge tone="admin" icon="key">Admin only</SectionBadge>}
        >
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl border border-mist-200 p-4">
              <Checkbox
                label={<span className="font-semibold">Give the Verified badge</span>}
                hint="Investors see a Verified badge beside the name. Give it once the registration, owner and bank checks are done."
                checked={form.values.verified}
                onChange={(ev) => form.set("verified")(ev.target.checked)}
              />
            </div>
            <TrustChecksField checked={form.values.trustChecks} onToggle={form.toggleCheck} />
            {form.values.verified && !["registration", "owner_identity", "bank_account"].every((c) => form.values.trustChecks.includes(c as never)) && (
              <Notice tone="caution">The Verified badge usually needs the registration, owner&apos;s identity and bank account checks first.</Notice>
            )}
          </div>
        </FormSection>

        <FormSection id="owner" step={7} icon="mail" title="Owner and reason" description="The owner gets an email invite to set a password and two-step sign-in. The invite lasts 7 days.">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <Field id="new-owner-name" label="Owner's name" error={e.ownerName}>
              <TextInput id="new-owner-name" value={form.values.ownerName} autoComplete="off" onChange={(ev) => form.set("ownerName")(ev.target.value)} {...errorProps("new-owner-name", e.ownerName)} />
            </Field>
            <Field id="new-owner-email" label="Owner's email address" error={e.ownerEmail}>
              <TextInput id="new-owner-email" type="email" autoComplete="off" value={form.values.ownerEmail} onChange={(ev) => form.set("ownerEmail")(ev.target.value)} {...errorProps("new-owner-email", e.ownerEmail)} />
            </Field>
            <Field id="new-reason" label="Why you're adding it" hint="Goes in the audit log. For example: “Met at the Dhaka trade fair, no application.”" error={e.reason} className="md:col-span-2">
              <TextArea id="new-reason" rows={3} value={form.values.reason} onChange={(ev) => form.set("reason")(ev.target.value)} {...errorProps("new-reason", e.reason)} />
            </Field>
          </div>
        </FormSection>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end xl:hidden">{actions}</div>
      </div>

      <aside className="flex flex-col gap-4 xl:sticky xl:top-6 xl:max-h-[calc(100dvh-3rem)] xl:self-start xl:overflow-y-auto xl:pb-2">
        <nav aria-label="Form sections" className="card hidden p-2 xl:block">
          <ol className="flex flex-col">
            {SECTIONS.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm text-ink-700 transition-colors hover:bg-mist-100 hover:text-ink-900">
                  <span className="tabular flex size-6 shrink-0 items-center justify-center rounded-lg bg-mist-100 text-xs font-semibold text-ink-700">{i + 1}</span>
                  <span className="flex-1">{s.label}</span>
                  {withErrors.has(s.id) && (
                    <span className="size-2 rounded-full bg-danger-700" aria-label="Has errors" />
                  )}
                </a>
              </li>
            ))}
          </ol>
        </nav>
        <ProfileStrengthCard strength={form.strength} />
        <CompanyPreviewCard values={form.values} verified={form.values.verified} checks={form.values.trustChecks} />
        <p className="flex gap-2 px-1 text-xs text-ink-500">
          <Icon name="document" className="size-4 shrink-0" />
          The logo and documents are added after the company exists, on its profile.
        </p>
        <div className="hidden flex-col gap-2 xl:flex">{actions}</div>
      </aside>
    </form>
  );
}
