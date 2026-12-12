"use client";

import { useProfileForm } from "@/hooks/company/useProfileForm";
import { fileHint } from "@/lib/companies/files";
import { Button, Field, FormError, Icon, Notice, Panel, StatusBadge, TextInput } from "@/components/ui";
import type { CompanyProfile } from "@/types/companies";
import { CompanyPreviewCard, ProfileStrengthCard } from "./ProfileAside";
import { BasicsFields, BusinessFields, ContactFields, FormSection, LeadersFields, LegalFields, SectionBadge, TrustChecksField } from "./ProfileFields";

/**
 * The company profile (A28): everything investors see on the company page.
 * Changes go live at once, with no review; the Verified badge is the admin's.
 */
export function ProfileForm({ profile, readOnly }: { profile: CompanyProfile; readOnly: boolean }) {
  const form = useProfileForm(profile);

  return (
    <form onSubmit={form.submit} noValidate className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-6">
      {form.error && <FormError>{form.error}</FormError>}
      {form.saved && <Notice tone="success">Saved. Investors see the changes now.</Notice>}

      <Panel title="Logo" actions={profile.verified ? <StatusBadge tone="success">Verified</StatusBadge> : undefined}>
        <div className="flex flex-wrap items-center gap-5">
          <span className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-mist-200 bg-mist-50">
            {form.logoPreview ? (
              // A logo from the API's own file store; next/image would need its host configured per environment.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={form.logoPreview} alt={`${profile.name} logo`} className="size-full object-contain" />
            ) : (
              <Icon name="building" className="size-8 text-ink-400" />
            )}
          </span>
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-2">
              <label className={`inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-mist-300 px-5 text-sm font-semibold text-ink-900 hover:border-ink-900 ${readOnly ? "pointer-events-none opacity-60" : ""}`}>
                {form.logoUploading ? "Uploading…" : form.logoPreview ? "Change logo" : "Upload logo"}
                <input
                  type="file"
                  accept="image/png,image/webp,image/svg+xml"
                  className="sr-only"
                  disabled={readOnly || form.logoUploading}
                  onChange={(e) => {
                    void form.changeLogo(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
              {form.logoPreview && !readOnly && (
                <Button tone="quiet" onClick={form.removeLogo}>
                  Remove logo
                </Button>
              )}
            </div>
            <p className="text-xs text-ink-500">{fileHint("logo")} Shown square.</p>
            {form.logoError && <p className="text-[13px] font-medium text-danger-700">{form.logoError}</p>}
          </div>
        </div>
      </Panel>

      <fieldset disabled={readOnly} className="flex min-w-0 flex-col gap-6">
        <FormSection id="basics" icon="building" title="Basics" description="Who the company is. The brand name and tagline sit at the top of its page.">
          <BasicsFields values={form.values} set={form.set} errors={form.fieldErrors} />
        </FormSection>
        <FormSection id="legal" icon="scale" title="Registration and tax" description="Proof the company legally exists. The registration number is set by Unisonex.">
          <LegalFields
            values={form.values}
            set={form.set}
            errors={form.fieldErrors}
            registration={
              <Field id="profile-registration" label="Registration number" hint="Ask Unisonex to change it." className="md:col-span-2">
                <TextInput id="profile-registration" value={profile.registrationNumber ?? ""} readOnly disabled className="tabular" />
              </Field>
            }
          />
        </FormSection>
        <FormSection id="contact" icon="pin" title="Head office and contact" description="A real address and a way to reach you. Investors trust a company they can find.">
          <ContactFields values={form.values} set={form.set} errors={form.fieldErrors} editors={form.editors} />
        </FormSection>
        <FormSection id="business" icon="chart" title="Business" description="What you do, how big you are, and who vouches for your numbers.">
          <BusinessFields values={form.values} set={form.set} errors={form.fieldErrors} editors={form.editors} />
        </FormSection>
        <FormSection id="leaders" icon="users" title="Leadership" description="Your founders and managers, shown with their roles.">
          <LeadersFields values={form.values} errors={form.fieldErrors} editors={form.editors} />
        </FormSection>
      </fieldset>

      <FormSection id="verification" icon="shield" title="Checked by Unisonex" description="What our team has checked. Investors see each tick on your page; send us the papers to add more." badge={<SectionBadge icon="lock">Set by Unisonex</SectionBadge>}>
        <TrustChecksField checked={profile.trustChecks} readOnly />
      </FormSection>

      <Panel title="Documents">
        {form.values.documents.length > 0 ? (
          <ul className="divide-y divide-mist-200 border-y border-mist-200">
            {form.values.documents.map((d) => (
              <li key={d.fileId} className="flex min-h-12 items-center gap-3 py-2 text-sm">
                <Icon name="document" className="size-5 shrink-0 text-ink-400" />
                <span className="flex-1 text-ink-900">{d.title}</span>
                {!readOnly && (
                  <Button tone="quiet" onClick={() => form.removeDocument(d.fileId)} aria-label={`Remove ${d.title}`}>
                    Remove
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-500">No documents yet. Investors see these on the company page, for example the company registration.</p>
        )}
        {!readOnly && (
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
            <Field id="document-title" label="Document name (optional)" className="flex-1">
              <TextInput id="document-title" value={form.documentTitle} placeholder="Company registration" onChange={(e) => form.setDocumentTitle(e.target.value)} />
            </Field>
            <label className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-mist-300 px-5 text-sm font-semibold text-ink-900 hover:border-ink-900">
              {form.documentUploading ? "Uploading…" : "Add a PDF"}
              <input
                type="file"
                accept="application/pdf"
                className="sr-only"
                disabled={form.documentUploading}
                onChange={(e) => {
                  void form.addDocument(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        )}
        <p className="mt-2 text-xs text-ink-500">{fileHint("document")}</p>
        {form.documentError && <p className="mt-1 text-[13px] font-medium text-danger-700">{form.documentError}</p>}
      </Panel>

      </div>

      <aside className="flex flex-col gap-4 xl:sticky xl:top-6 xl:self-start">
        <ProfileStrengthCard strength={form.strength} />
        <CompanyPreviewCard values={form.values} verified={profile.verified} checks={profile.trustChecks} />
        {!readOnly && (
          <Button type="submit" tone="primary" busy={form.pending} busyLabel="Saving…" className="w-full">
            Save profile
          </Button>
        )}
      </aside>
    </form>
  );
}
