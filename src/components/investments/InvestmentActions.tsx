"use client";

import { ReasonDialog } from "@/components/investors/ReasonDialog";
import { CodeStepFields, PreviewActions } from "@/components/shared/StepUpParts";
import { useInvestmentActions } from "@/hooks/investments/useInvestments";
import { canCancel, canRunPayout } from "@/lib/investments/form";
import { signedCents } from "@/lib/investments/labels";
import { formatUnitValue } from "@/lib/sales/formula";
import { formatCents } from "@/lib/utils/format";
import { Button, Checkbox, Dialog, Facts, Field, LocalTime, Notice, TextArea, errorProps } from "@/components/ui";
import type { InvestmentAdmin } from "@/types/investments";

/**
 * The admin's buttons on one investment (flow F14): run a stuck payout by
 * hand after a preview, cancel a running one with the whole amount back, and
 * turn auto-renew off or on.
 */
export function InvestmentActions({ investment: inv, allowed }: { investment: InvestmentAdmin; allowed: { payout: boolean; cancel: boolean } }) {
  const a = useInvestmentActions(inv);
  const p = a.payout;
  const amount = formatCents(inv.amountCents);
  const showPayout = allowed.payout && canRunPayout(inv);
  const showCancel = allowed.cancel && canCancel(inv);
  if (!showPayout && !showCancel && !a.notice) return null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {showPayout && (
          <Button tone="primary" onClick={p.open} className="min-h-11">
            Run payout by hand
          </Button>
        )}
        {showCancel && (
          <>
            <Button tone="danger" onClick={a.cancel.open} className="min-h-11">
              Cancel investment
            </Button>
            <Button tone="quiet" onClick={a.renewal.open} className="min-h-11">
              {inv.autoRenew ? "Turn auto-renew off" : "Turn auto-renew on"}
            </Button>
          </>
        )}
      </div>
      {a.notice && <Notice tone="success">{a.notice}</Notice>}

      <Dialog open={p.isOpen} onClose={p.close} wide title={`Run ${inv.investor.name}'s payout by hand?`} error={p.error} onSubmit={p.submit} actions={<PreviewActions form={p} apply="Pay out" />}>
        {p.askingCode ? (
          <CodeStepFields id="payout-code" form={p} />
        ) : (
          <>
            <p className="text-sm">
              The payout rule is the same as always: the investor is never paid more than it gives, and Low risk never pays less than the {amount} put in. The preview can&apos;t be edited.
            </p>
            <Checkbox
              checked={p.values.useLatestData}
              onChange={(e) => p.setValue("useLatestData", e.target.checked)}
              label="Count missing periods as no sales"
              hint="The unit value holds for them. They're saved as zero rows in your name and locked. Flagged rows are still left out until released."
            />
            <Field id="payout-reason" label="Reason" hint="Goes in the audit log, e.g. “Company confirmed no sales on 30 Nov.”" error={p.fieldErrors.reason}>
              <TextArea id="payout-reason" rows={2} value={p.values.reason} onChange={(e) => p.setValue("reason", e.target.value)} {...errorProps("payout-reason", p.fieldErrors.reason)} />
            </Field>
            {p.preview && (
              <div className="rounded-xl border border-ink-900/10 p-4">
                <Facts
                  items={[
                    { label: "Unit value at start", value: <span className="tabular">{formatUnitValue(p.preview.startUnitValue)}</span> },
                    { label: "Unit value at end", value: <span className="tabular">{formatUnitValue(p.preview.endUnitValue)}</span> },
                    { label: "Amount in", value: <span className="tabular">{amount}</span> },
                    { label: "Profit", value: <span className="tabular">{signedCents(p.preview.profitCents)}</span> },
                    { label: "Transaction fee", value: <span className="tabular">{p.preview.transactionFeeCents ? `−${formatCents(p.preview.transactionFeeCents)}` : formatCents(0)}</span> },
                    { label: "Investor receives", value: <span className="font-semibold tabular">{formatCents(p.preview.payoutCents)}</span> },
                    ...(p.preview.periodsUsed
                      ? [
                          {
                            label: "Sales periods used",
                            value: (
                              <span>
                                {p.preview.periodsUsed.count} from <LocalTime iso={p.preview.periodsUsed.from} /> to <LocalTime iso={p.preview.periodsUsed.to} />
                              </span>
                            ),
                          },
                        ]
                      : []),
                  ]}
                />
                {p.preview.lowRiskFloorApplied && <p className="mt-3 text-sm text-ink-700">The unit value fell, so Low risk protection applies: the investor gets the full amount back and the platform bears the loss.</p>}
              </div>
            )}
            {p.problem && <p role="alert" className="rounded-xl border border-danger-700/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700">{p.problem}</p>}
          </>
        )}
      </Dialog>

      <ReasonDialog id="cancel" form={a.cancel} title={`Cancel ${inv.investor.name}'s ${amount} investment?`} confirm="Cancel investment" busyLabel="Cancelling…" tone="danger">
        <p className="text-sm">The whole {amount} goes back to their Available, with no fee, even though their own 15 minutes have passed. They aren&apos;t notified, so tell them why yourself.</p>
      </ReasonDialog>

      <ReasonDialog
        id="renew"
        form={a.renewal}
        title={inv.autoRenew ? "Turn auto-renew off?" : "Turn auto-renew on?"}
        confirm={inv.autoRenew ? "Turn it off" : "Turn it on"}
        busyLabel="Saving…"
      >
        <p className="text-sm">
          {inv.autoRenew
            ? "At the end it pays out into their wallet instead of starting again."
            : "At the end it starts again with the payout, if the campaign is still live."}
        </p>
      </ReasonDialog>
    </div>
  );
}
