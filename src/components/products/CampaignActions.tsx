"use client";

import { useCampaign } from "@/hooks/products/useCampaign";
import { closeLabel, resumeLabel, type CampaignActions as Allowed } from "@/lib/products/campaign";
import { formatCents, formatNumber } from "@/lib/utils/format";
import { Button, CodeInput, Dialog, Field, Notice, TextArea, TextInput, errorProps } from "@/components/ui";
import type { ProductAdmin } from "@/types/products";

/**
 * The Campaign tab's buttons and their dialogs (flow F6). Pause is "Pause
 * campaign" for everyone and happens at once; resume and close are requests
 * for a company owner and direct for an admin.
 */
export function CampaignActions({ product, allowed, companyId, now }: { product: ProductAdmin; allowed: Allowed; companyId?: string; now: number }) {
  const { pause, resume, close, notice } = useCampaign(product, { companyId });
  const c = product.campaign;
  if (!c) return null;

  const resumeWaiting = Boolean(allowed.pending.resume) && !allowed.direct;
  const closeWaiting = Boolean(allowed.pending.close) && !allowed.direct;
  const affected = (
    <ul className="list-disc space-y-1 pl-5 text-sm">
      <li>New investments stop now.</li>
      <li>
        {formatNumber(c.runningCount)} running {c.runningCount === 1 ? "investment" : "investments"} ({formatCents(c.runningCents)}) keep running and pay out as normal.
      </li>
      <li>{formatNumber(c.autoRenewCount)} set to auto-renew will return to wallets instead.</li>
    </ul>
  );

  return (
    <div className="flex flex-col gap-3">
      {notice && <Notice tone="success">{notice}</Notice>}
      {allowed.blockedReason && <Notice tone="info">{allowed.blockedReason}</Notice>}
      <div className="flex flex-wrap gap-2">
        {allowed.pause && (
          <Button tone="danger" onClick={pause.open}>
            Pause campaign
          </Button>
        )}
        {allowed.resume && (
          <Button tone="primary" onClick={resume.open} disabled={resumeWaiting}>
            {resumeLabel(allowed.direct)}
          </Button>
        )}
        {allowed.close && (
          <Button tone="quiet" onClick={close.open} disabled={closeWaiting}>
            {closeLabel(allowed.direct)}
          </Button>
        )}
      </div>
      {(resumeWaiting || closeWaiting) && (
        <p className="text-sm text-ink-500">You already asked to {resumeWaiting ? "resume" : "close"} this. Cancel that request below to ask again.</p>
      )}
      {c.status === "paused" && Date.parse(c.endsAt) <= now && (
        <p className="text-sm text-ink-500">The closing date has passed, so it can&apos;t resume. Move the closing date first.</p>
      )}

      <Dialog
        open={pause.isOpen}
        onClose={pause.close}
        title={`Pause ${product.name}?`}
        error={pause.error}
        onSubmit={pause.submit}
        actions={
          <>
            <Button onClick={pause.close}>Keep it live</Button>
            <Button type="submit" tone="danger" busy={pause.pending} busyLabel="Pausing…">
              Pause campaign
            </Button>
          </>
        }
      >
        {affected}
        <p className="text-sm">{allowed.direct ? "The company is told by email." : "Every admin is told by email. To open it again, you ask an admin."}</p>
        <Field id="pause-reason" label="Reason" hint="Shown in the audit log." error={pause.fieldErrors.reason}>
          <TextArea id="pause-reason" rows={3} value={pause.values.reason} onChange={(e) => pause.setValue("reason", e.target.value)} {...errorProps("pause-reason", pause.fieldErrors.reason)} />
        </Field>
      </Dialog>

      <Dialog
        open={resume.isOpen}
        onClose={resume.close}
        title={allowed.direct ? `Resume ${product.name}?` : `Ask to resume ${product.name}?`}
        error={resume.error}
        onSubmit={resume.submit}
        actions={
          <>
            <Button onClick={resume.close}>Cancel</Button>
            <Button type="submit" tone="primary" busy={resume.pending} busyLabel="Sending…">
              {allowed.direct ? "Resume campaign" : "Send request"}
            </Button>
          </>
        }
      >
        <p className="text-sm">
          {allowed.direct
            ? `New investments open again now. ${formatNumber(c.watcherCount)} people watching it are told.`
            : "It stays paused until an admin approves. You get an email when they decide."}
        </p>
        <Field id="resume-reason" label="Reason" hint={allowed.direct ? "Goes in the audit log." : "An admin reads this."} error={resume.fieldErrors.reason}>
          <TextArea id="resume-reason" rows={3} value={resume.values.reason} onChange={(e) => resume.setValue("reason", e.target.value)} {...errorProps("resume-reason", resume.fieldErrors.reason)} />
        </Field>
      </Dialog>

      <Dialog
        open={close.isOpen}
        onClose={close.close}
        title={allowed.direct ? `Close ${product.name}?` : `Ask to close ${product.name}?`}
        error={close.error}
        onSubmit={close.submit}
        actions={
          <>
            <Button onClick={close.askingCode ? close.back : close.close}>{close.askingCode ? "Back" : "Cancel"}</Button>
            <Button type="submit" tone="danger" busy={close.pending} busyLabel={close.askingCode ? "Checking…" : "Closing…"}>
              {close.askingCode ? "Confirm and close" : allowed.direct ? "Close campaign" : "Send request"}
            </Button>
          </>
        }
      >
        {close.askingCode ? (
          <CodeInput id="close-code" label="Code from your authenticator app" value={close.code} onChange={close.setCode} invalid={Boolean(close.codeError)} describedBy={close.codeError ? "close-code-error" : undefined} />
        ) : (
          <>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              <li>It never opens again. A new round is a new product.</li>
              <li>Running investments keep running and pay out as normal. Auto-renew is skipped.</li>
            </ul>
            <Field id="close-reason" label="Reason" hint="Goes in the audit log." error={close.fieldErrors.reason}>
              <TextArea id="close-reason" rows={3} value={close.values.reason} onChange={(e) => close.setValue("reason", e.target.value)} {...errorProps("close-reason", close.fieldErrors.reason)} />
            </Field>
            <Field id="close-confirm" label={`Type ${product.name} to confirm`} error={close.fieldErrors.confirmName}>
              <TextInput id="close-confirm" value={close.values.confirmName} onChange={(e) => close.setValue("confirmName", e.target.value)} autoComplete="off" {...errorProps("close-confirm", close.fieldErrors.confirmName)} />
            </Field>
          </>
        )}
        {close.codeError && (
          <p id="close-code-error" className="text-[13px] font-medium text-danger-700">
            {close.codeError}
          </p>
        )}
      </Dialog>
    </div>
  );
}
