"use client";

import { useInvestorAdmin } from "@/hooks/investors/useInvestor";
import { closeBlocker } from "@/lib/investors/form";
import { countries } from "@/lib/utils/countries";
import { Button, Dialog, Field, FormError, LocalTime, Notice, Select, TextArea, TextInput, errorProps } from "@/components/ui";
import { ReasonDialog } from "./ReasonDialog";
import type { InvestorAdmin } from "@/types/investors";

type Allowed = { edit: boolean; freeze: boolean; actAs: boolean };

/**
 * The buttons on an investor's page and their dialogs (flows F15, F15a).
 * Each says what happens to the investor before it happens.
 */
export function InvestorActions({ investor, allowed }: { investor: InvestorAdmin; allowed: Allowed }) {
  const a = useInvestorAdmin(investor);
  const { edit } = a;
  const frozen = investor.status === "frozen";
  const closed = investor.status === "closed";
  const blocker = closeBlocker(investor);
  const name = investor.fullName;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {allowed.actAs && !closed && (
          <Button tone="primary" onClick={a.actAs.open}>
            Act as this investor
          </Button>
        )}
        {allowed.edit && !closed && <Button onClick={edit.open}>Edit details</Button>}
        {allowed.freeze && !closed && (
          <Button tone={frozen ? "secondary" : "quiet"} onClick={a.freeze.open}>
            {frozen ? "Take off hold" : "Put on hold"}
          </Button>
        )}
        {allowed.edit && !closed && (
          <>
            {investor.twoFactorEnabled && <Button onClick={a.resetTwoFactor.open}>Reset two-step sign-in</Button>}
            <Button onClick={() => void a.passwordReset()} busy={a.sendingReset} busyLabel="Sending…">
              Send password reset
            </Button>
            <Button tone="quiet" onClick={a.close.open}>
              Close account
            </Button>
          </>
        )}
      </div>
      {a.resetError && <FormError>{a.resetError}</FormError>}
      {a.notice && <Notice tone="success">{a.notice}</Notice>}
      {a.link && (
        <Notice tone="caution">
          <span className="flex flex-col gap-2">
            <span>
              The link works once, until <LocalTime iso={a.link.expiresAt} />. The investor app opens as {name} for 30 minutes, with a red bar on top. {name} isn&apos;t told.
            </span>
            {a.link.othersActing.length > 0 && <span>{a.link.othersActing.map((o) => o.name).join(" and ")} {a.link.othersActing.length === 1 ? "is" : "are"} acting as this investor right now.</span>}
            <span className="flex flex-wrap gap-2">
              <a href={a.link.url} target="_blank" rel="noopener noreferrer" onClick={a.dismissLink} className="font-semibold text-ink-900 underline underline-offset-4">
                Open the investor app as {name}
              </a>
              <button type="button" onClick={a.dismissLink} className="text-ink-500 underline underline-offset-4 hover:text-ink-900">
                Not now
              </button>
            </span>
          </span>
        </Notice>
      )}

      <ReasonDialog id="act-as" form={a.actAs} title={`Act as ${name}?`} confirm="Get the link" busyLabel="Getting the link…">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>The investor app opens in a new tab, as {name}, for 30 minutes.</li>
          <li>You can do anything they can, except change their password or mark notifications read.</li>
          <li>Where the app would text them a code, it asks for your authenticator code instead.</li>
          <li>{name} isn&apos;t told. The audit log shows you acting for them.</li>
        </ul>
        {investor.counts.openActAsSessions > 0 && <Notice tone="caution">Another admin is acting as this investor right now. You can still open it.</Notice>}
      </ReasonDialog>

      <ReasonDialog
        id="freeze"
        form={a.freeze}
        title={frozen ? `Take ${name} off hold?` : `Put ${name} on hold?`}
        confirm={frozen ? "Take off hold" : "Put on hold"}
        busyLabel="Saving…"
        tone={frozen ? "primary" : "danger"}
      >
        {frozen ? (
          <p className="text-sm">They can invest, deposit, withdraw and add addresses again.</p>
        ) : (
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>They can sign in and see everything, but not invest, deposit, withdraw or add an address.</li>
            <li>The app tells them: &ldquo;Your account is on hold. Contact us.&rdquo;</li>
            <li>Running investments keep paying out into Available.</li>
          </ul>
        )}
      </ReasonDialog>

      <ReasonDialog id="close" form={a.close} title={`Close ${name}'s account?`} confirm="Close account" busyLabel="Closing…" tone="danger">
        {blocker ? <Notice tone="caution">{blocker}</Notice> : <p className="text-sm">They can&apos;t sign in any more. Their records are kept, as the law asks.</p>}
      </ReasonDialog>

      <ReasonDialog id="reset-2fa" form={a.resetTwoFactor} title="Reset two-step sign-in?" confirm="Reset two-step sign-in" busyLabel="Resetting…">
        <p className="text-sm">For a lost phone. Two-step sign-in turns off and {name} is signed out everywhere. They can turn it on again in the app.</p>
      </ReasonDialog>

      <Dialog
        open={edit.isOpen}
        onClose={edit.close}
        title={`Edit ${name}'s details`}
        error={edit.error}
        onSubmit={edit.submit}
        actions={
          <>
            <Button onClick={edit.close}>Cancel</Button>
            <Button type="submit" tone="primary" busy={edit.pending} busyLabel="Saving…">
              Save details
            </Button>
          </>
        }
      >
        <Field id="edit-name" label="Full name" error={edit.fieldErrors.fullName}>
          <TextInput id="edit-name" value={edit.values.fullName} onChange={(e) => edit.setValue("fullName", e.target.value)} {...errorProps("edit-name", edit.fieldErrors.fullName)} />
        </Field>
        <Field id="edit-email" label="Email address" error={edit.fieldErrors.email}>
          <TextInput id="edit-email" type="email" value={edit.values.email} onChange={(e) => edit.setValue("email", e.target.value)} {...errorProps("edit-email", edit.fieldErrors.email)} />
        </Field>
        <Field id="edit-phone" label="Phone" hint="With the country code. A new number signs them out everywhere." error={edit.fieldErrors.phone}>
          <TextInput id="edit-phone" type="tel" value={edit.values.phone} onChange={(e) => edit.setValue("phone", e.target.value)} className="tabular" {...errorProps("edit-phone", edit.fieldErrors.phone)} />
        </Field>
        <Field id="edit-country" label="Country" error={edit.fieldErrors.country}>
          <Select id="edit-country" value={edit.values.country} onChange={(e) => edit.setValue("country", e.target.value)} {...errorProps("edit-country", edit.fieldErrors.country)}>
            <option value="">Choose a country</option>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="edit-reason" label="Reason" hint="Goes in the audit log." error={edit.fieldErrors.reason}>
          <TextArea id="edit-reason" rows={2} value={edit.values.reason} onChange={(e) => edit.setValue("reason", e.target.value)} {...errorProps("edit-reason", edit.fieldErrors.reason)} />
        </Field>
      </Dialog>
    </div>
  );
}
