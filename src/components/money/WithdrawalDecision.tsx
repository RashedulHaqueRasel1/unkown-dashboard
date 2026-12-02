"use client";

import { ReasonDialog } from "@/components/investors/ReasonDialog";
import { useWithdrawalDecision } from "@/hooks/money/useWithdrawals";
import { coinOn } from "@/lib/money/labels";
import { formatCents } from "@/lib/utils/format";
import { Button, Dialog, Field, FormError, Notice, TextArea, TextInput, errorProps } from "@/components/ui";
import type { WithdrawalAdmin } from "@/types/money";

/**
 * The decision on one withdrawal (flow F13): approve with a code and the
 * amount typed again, reject with a reason the investor reads, or hold it
 * with a note for staff while someone checks.
 */
export function WithdrawalDecision({ withdrawal: w, nextHref }: { withdrawal: WithdrawalAdmin; nextHref?: string | null }) {
  const amount = formatCents(w.quote.amountCents);
  const d = useWithdrawalDecision(w.id, { amountCents: w.quote.amountCents, nextHref });
  const waiting = w.reviewStatus === "awaiting_review";
  const held = w.reviewStatus === "on_hold";

  return (
    <div className="flex flex-col gap-3">
      {(waiting || held) && (
        <div className="flex flex-wrap gap-2">
          {waiting && (
            <Button tone="primary" onClick={d.approve.open} data-shortcut="approve" aria-keyshortcuts="a" className="min-h-11">
              {`Approve ${amount} withdrawal`}
            </Button>
          )}
          {held && (
            <Button tone="primary" onClick={() => void d.release()} busy={d.releasing} busyLabel="Taking off hold…" className="min-h-11">
              Take off hold
            </Button>
          )}
          <Button tone="danger" onClick={d.reject.open} data-shortcut="reject" aria-keyshortcuts="r" className="min-h-11">
            Reject
          </Button>
          {waiting && (
            <Button tone="quiet" onClick={d.hold.open} className="min-h-11">
              Put on hold
            </Button>
          )}
        </div>
      )}
      {d.notice && <Notice tone="success">{d.notice}</Notice>}
      {d.releaseError && <FormError>{d.releaseError}</FormError>}

      <ReasonDialog
        id="approve"
        form={d.approve}
        title={`Approve ${amount} to ${w.investor.name}?`}
        confirm={`Approve ${amount} withdrawal`}
        busyLabel="Approving…"
        reasonLabel="Note (optional)"
        reasonHint="Staff only. Goes in the audit log."
      >
        <p className="text-sm">
          {formatCents(w.quote.receiveCents)} in {coinOn(w.address.asset, w.address.network)} is sent to <span className="font-mono break-all">{w.address.address}</span>. Once sent, it
          can&apos;t be taken back.
        </p>
        <Field id="approve-confirm" label={`Type ${amount} to confirm`} error={d.approve.fieldErrors.confirm}>
          <TextInput
            id="approve-confirm"
            inputMode="decimal"
            autoComplete="off"
            value={d.approve.values.confirm}
            onChange={(e) => d.approve.setValue("confirm", e.target.value)}
            className="tabular"
            {...errorProps("approve-confirm", d.approve.fieldErrors.confirm)}
          />
        </Field>
      </ReasonDialog>

      <ReasonDialog
        id="reject"
        form={d.reject}
        title={`Reject ${w.investor.name}'s ${amount} withdrawal?`}
        confirm="Reject withdrawal"
        busyLabel="Rejecting…"
        tone="danger"
        reasonLabel="Reason the investor reads"
        reasonHint={"Write it for them, e.g. “We couldn’t confirm this address belongs to you. Contact us to withdraw.”"}
      >
        <p className="text-sm">The whole {amount} goes back to their Available, with no fee. They get a notification with your reason.</p>
      </ReasonDialog>

      <Dialog
        open={d.hold.isOpen}
        onClose={d.hold.close}
        title="Put this withdrawal on hold?"
        error={d.hold.error}
        onSubmit={d.hold.submit}
        actions={
          <>
            <Button onClick={d.hold.close}>Cancel</Button>
            <Button type="submit" tone="primary" busy={d.hold.pending} busyLabel="Holding…">
              Put on hold
            </Button>
          </>
        }
      >
        <p className="text-sm">Nothing is sent while it&apos;s on hold. The investor still sees it as pending and isn&apos;t told.</p>
        <Field id="hold-note" label="What are you waiting for?" hint="Staff only, for whoever picks it up next." error={d.hold.fieldErrors.note}>
          <TextArea id="hold-note" rows={3} value={d.hold.values.note} onChange={(e) => d.hold.setValue("note", e.target.value)} {...errorProps("hold-note", d.hold.fieldErrors.note)} />
        </Field>
      </Dialog>
    </div>
  );
}
