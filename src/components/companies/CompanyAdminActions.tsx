"use client";

import { useCompanyAdmin } from "@/hooks/companies/useCompanyAdmin";
import { Button, Checkbox, Dialog, Field, FormError, Notice, TextArea, TextInput, errorProps } from "@/components/ui";
import type { CompanyAdmin } from "@/types/companies";
import { TrustChecksField } from "./ProfileFields";

/**
 * What an admin can do on a company's page: act as it (flow F10), change the
 * admin-only details, set a new owner, and suspend or reactivate it. Each
 * change asks for a reason for the audit log.
 */
export function CompanyAdminActions({ company }: { company: CompanyAdmin }) {
  const { suspend, owner, details, toggleCheck, actAs, startingActAs, actAsError } = useCompanyAdmin(company);
  const suspending = company.status === "active";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button tone="primary" busy={startingActAs} busyLabel="Opening…" onClick={() => void actAs()}>
          Act as this company
        </Button>
        <Button onClick={details.open}>Verification and admin details</Button>
        <Button onClick={owner.open}>Set a new owner</Button>
        <Button tone={suspending ? "quiet" : "secondary"} onClick={suspend.open}>
          {suspending ? "Suspend company" : "Reactivate company"}
        </Button>
      </div>
      {actAsError && <FormError>{actAsError}</FormError>}

      <Dialog
        open={suspend.isOpen}
        onClose={suspend.close}
        title={suspending ? `Suspend ${company.name}?` : `Reactivate ${company.name}?`}
        error={suspend.error}
        onSubmit={suspend.submit}
        actions={
          <>
            <Button onClick={suspend.close}>Cancel</Button>
            <Button type="submit" tone={suspending ? "danger" : "primary"} busy={suspend.pending} busyLabel={suspending ? "Suspending…" : "Reactivating…"}>
              {suspending ? "Suspend company" : "Reactivate company"}
            </Button>
          </>
        }
      >
        {suspending ? (
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>Everyone on its team is signed out now.</li>
            <li>They can sign in again and look, but not change anything or submit products.</li>
            <li>Running campaigns keep running. Pause them separately if you need to.</li>
          </ul>
        ) : (
          <p className="text-sm">Its team can change their profile and products again.</p>
        )}
        <Field id="suspend-reason" label="Reason" hint="Goes in the audit log." error={suspend.fieldErrors.reason}>
          <TextArea id="suspend-reason" rows={3} value={suspend.values.reason} onChange={(e) => suspend.setValue("reason", e.target.value)} {...errorProps("suspend-reason", suspend.fieldErrors.reason)} />
        </Field>
      </Dialog>

      <Dialog
        open={owner.isOpen}
        onClose={owner.close}
        title="Set a new owner"
        error={owner.error}
        onSubmit={owner.submit}
        actions={
          <>
            <Button onClick={owner.close}>Cancel</Button>
            <Button type="submit" tone="primary" busy={owner.pending} busyLabel="Saving…">
              Make them owner
            </Button>
          </>
        }
      >
        <p className="text-sm">For when the owner has left. Someone already on the team becomes owner; anyone else gets an invite.</p>
        <Field id="owner-name" label="Name" error={owner.fieldErrors.name}>
          <TextInput id="owner-name" value={owner.values.name} onChange={(e) => owner.setValue("name", e.target.value)} {...errorProps("owner-name", owner.fieldErrors.name)} />
        </Field>
        <Field id="owner-email" label="Email address" error={owner.fieldErrors.email}>
          <TextInput id="owner-email" type="email" value={owner.values.email} onChange={(e) => owner.setValue("email", e.target.value)} {...errorProps("owner-email", owner.fieldErrors.email)} />
        </Field>
        <Field id="owner-reason" label="Reason" hint="Goes in the audit log." error={owner.fieldErrors.reason}>
          <TextArea id="owner-reason" rows={2} value={owner.values.reason} onChange={(e) => owner.setValue("reason", e.target.value)} {...errorProps("owner-reason", owner.fieldErrors.reason)} />
        </Field>
      </Dialog>

      <Dialog
        open={details.isOpen}
        onClose={details.close}
        title="Verification and admin details"
        wide
        error={details.error}
        onSubmit={details.submit}
        actions={
          <>
            <Button onClick={details.close}>Cancel</Button>
            <Button type="submit" tone="primary" busy={details.pending} busyLabel="Saving…">
              Save details
            </Button>
          </>
        }
      >
        <Checkbox
          label="Verified company"
          hint="Investors see a Verified badge on its page. Only admins can give it."
          checked={details.values.verified}
          onChange={(e) => details.setValue("verified", e.target.checked)}
        />
        <fieldset>
          <legend className="text-[13px] font-medium text-ink-900">What you have checked</legend>
          <p className="mt-1 mb-3 text-xs text-ink-500">Each tick shows on the company page as “Checked by Unisonex”.</p>
          <TrustChecksField checked={details.values.trustChecks} onToggle={toggleCheck} />
        </fieldset>
        <Field id="details-slug" label="Address name" hint={`In the investor app's address: /companies/${details.values.slug || "…"}`} error={details.fieldErrors.slug}>
          <TextInput id="details-slug" value={details.values.slug} onChange={(e) => details.setValue("slug", e.target.value)} {...errorProps("details-slug", details.fieldErrors.slug)} />
        </Field>
        {details.values.slug !== company.slug && <Notice tone="caution">Changing the address name breaks links investors have already shared.</Notice>}
        <Field id="details-registration" label="Registration number" error={details.fieldErrors.registrationNumber}>
          <TextInput id="details-registration" value={details.values.registrationNumber} onChange={(e) => details.setValue("registrationNumber", e.target.value)} className="tabular" {...errorProps("details-registration", details.fieldErrors.registrationNumber)} />
        </Field>
        <Field id="details-reason" label="Reason" hint="Goes in the audit log." error={details.fieldErrors.reason}>
          <TextArea id="details-reason" rows={2} value={details.values.reason} onChange={(e) => details.setValue("reason", e.target.value)} {...errorProps("details-reason", details.fieldErrors.reason)} />
        </Field>
      </Dialog>
    </div>
  );
}

