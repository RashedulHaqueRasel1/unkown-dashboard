"use client";

import { useCreateCompany } from "@/hooks/companies/useCompanyAdmin";
import { Button, ButtonLink, Field, FormError, Panel, TextArea, TextInput, errorProps } from "@/components/ui";
import { ProfileFields } from "./ProfileFields";

/**
 * Adding a company without an application (A23): for testing, or a company
 * met by phone. The owner gets an invite; the reason goes in the audit log.
 */
export function NewCompanyForm() {
  const form = useCreateCompany();
  const e = form.fieldErrors;

  return (
    <form onSubmit={form.submit} noValidate className="flex flex-col gap-6">
      {form.error && <FormError>{form.error}</FormError>}

      <Panel title="Company">
        <ProfileFields
          values={form.values}
          set={form.setProfile}
          errors={e}
          onToggleCountry={form.toggleCountry}
          extra={
            <Field id="new-registration" label="Registration number" error={e.registrationNumber}>
              <TextInput id="new-registration" value={form.values.registrationNumber} onChange={(ev) => form.set("registrationNumber")(ev.target.value)} className="tabular" {...errorProps("new-registration", e.registrationNumber)} />
            </Field>
          }
        />
      </Panel>

      <Panel title="Owner">
        <p className="mb-4 text-sm text-ink-500">They get an email invite to set a password and two-step sign-in. The invite lasts 7 days.</p>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Field id="new-owner-name" label="Owner's name" error={e.ownerName}>
            <TextInput id="new-owner-name" value={form.values.ownerName} onChange={(ev) => form.set("ownerName")(ev.target.value)} {...errorProps("new-owner-name", e.ownerName)} />
          </Field>
          <Field id="new-owner-email" label="Owner's email address" error={e.ownerEmail}>
            <TextInput id="new-owner-email" type="email" value={form.values.ownerEmail} onChange={(ev) => form.set("ownerEmail")(ev.target.value)} {...errorProps("new-owner-email", e.ownerEmail)} />
          </Field>
        </div>
      </Panel>

      <Panel title="Why you're adding it">
        <Field id="new-reason" label="Reason" hint="Goes in the audit log. For example: “Met at the Dhaka trade fair, no application.”" error={e.reason}>
          <TextArea id="new-reason" rows={3} value={form.values.reason} onChange={(ev) => form.set("reason")(ev.target.value)} {...errorProps("new-reason", e.reason)} />
        </Field>
      </Panel>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <ButtonLink href="/companies">Cancel</ButtonLink>
        <Button type="submit" tone="primary" busy={form.pending} busyLabel="Adding…">
          Add company and invite owner
        </Button>
      </div>
    </form>
  );
}
