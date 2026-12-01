"use client";

import { useProfileForm } from "@/hooks/company/useProfileForm";
import { fileHint } from "@/lib/companies/files";
import { Button, Field, FormError, Icon, Notice, Panel, StatusBadge, TextInput } from "@/components/ui";
import type { CompanyProfile } from "@/types/companies";
import { ProfileFields } from "./ProfileFields";

/**
 * The company profile (A28): everything investors see on the company page.
 * Changes go live at once, with no review; the Verified badge is the admin's.
 */
export function ProfileForm({ profile, readOnly }: { profile: CompanyProfile; readOnly: boolean }) {
  const form = useProfileForm(profile);

  return (
    <form onSubmit={form.submit} noValidate className="flex flex-col gap-6">
      {form.error && <FormError>{form.error}</FormError>}
      {form.saved && <Notice tone="success">Saved. Investors see the changes now.</Notice>}

      <Panel title="Logo" actions={profile.verified ? <StatusBadge tone="success">Verified</StatusBadge> : undefined}>
        <div className="flex flex-wrap items-center gap-5">
          <span className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-ink-900/10 bg-sand-50">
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
              <label className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border border-ink-900/20 px-5 text-sm font-semibold text-ink-900 hover:border-ink-900 ${readOnly ? "pointer-events-none opacity-60" : ""}`}>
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

      <Panel title="About the company">
        <fieldset disabled={readOnly}>
          <ProfileFields values={form.values} set={form.set} errors={form.fieldErrors} onToggleCountry={form.toggleCountry} />
        </fieldset>
      </Panel>

      <Panel title="Documents">
        {form.values.documents.length > 0 ? (
          <ul className="divide-y divide-ink-900/10 border-y border-ink-900/10">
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
            <label className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full border border-ink-900/20 px-5 text-sm font-semibold text-ink-900 hover:border-ink-900">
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

      {!readOnly && (
        <div className="flex justify-end">
          <Button type="submit" tone="primary" busy={form.pending} busyLabel="Saving…">
            Save profile
          </Button>
        </div>
      )}
    </form>
  );
}
