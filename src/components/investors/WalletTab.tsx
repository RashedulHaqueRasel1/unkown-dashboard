"use client";

import { useAdjustBalance } from "@/hooks/investors/useInvestor";
import { adjustSummary } from "@/lib/investors/form";
import { formatCents } from "@/lib/utils/format";
import { Button, CodeInput, Dialog, Facts, Field, LocalTime, Notice, Panel, TextArea, TextInput, errorProps } from "@/components/ui";
import type { InvestorAdmin } from "@/types/investors";

/**
 * The investor's money as they see it (A68 `wallet`, `portfolio`), and
 * "Adjust balance" (A93), which changes Available only.
 */
export function WalletTab({ investor, canAdjust }: { investor: InvestorAdmin; canAdjust: boolean }) {
  const { wallet: w, portfolio: p } = investor;
  const f = useAdjustBalance(investor.id, w.availableCents);
  const summary = adjustSummary(f.values, w.availableCents);
  const profit = p.currentValueCents - p.investedNowCents;

  return (
    <div className="flex flex-col gap-6">
      {f.notice && <Notice tone="success">{f.notice}</Notice>}
      <Panel
        title="Wallet"
        actions={
          canAdjust && investor.status !== "closed" ? (
            <Button onClick={f.open} className="min-h-11">
              Adjust balance
            </Button>
          ) : undefined
        }
      >
        <p className="text-3xl font-semibold text-ink-900 tabular">{formatCents(w.totalCents)}</p>
        <p className="mt-1 text-sm text-ink-500">Total, in {w.currency}</p>
        <div className="mt-5">
          <Facts
            items={[
              { label: "Available", value: <span className="tabular">{formatCents(w.availableCents)}</span> },
              { label: "Locked in Low risk", value: <span className="tabular">{formatCents(w.lockedLowRiskCents)}</span> },
              { label: "In High risk", value: <span className="tabular">{formatCents(w.inHighRiskCents)}</span> },
              { label: "Pending", value: <span className="tabular">{formatCents(w.pendingCents)}</span> },
              { label: "Profit not withdrawn", value: <span className="tabular">{formatCents(w.unwithdrawnProfitCents)}</span> },
              { label: "Next unlock", value: w.nextUnlockAt ? <LocalTime iso={w.nextUnlockAt} /> : "None" },
              { label: "Next payout", value: w.nextPayoutAt ? <LocalTime iso={w.nextPayoutAt} /> : "None" },
            ]}
          />
        </div>
      </Panel>

      <Panel title="Investments">
        <Facts
          items={[
            { label: "Invested now", value: <span className="tabular">{formatCents(p.investedNowCents)}</span> },
            {
              label: "Current value",
              value: (
                <span className="tabular">
                  {formatCents(p.currentValueCents)} ({profit < 0 ? `−${formatCents(-profit)}` : `+${formatCents(profit)}`} so far)
                </span>
              ),
            },
            {
              label: "All-time profit, after fees",
              value: <span className="tabular">{p.allTimeProfitCents < 0 ? `−${formatCents(-p.allTimeProfitCents)} loss` : `+${formatCents(p.allTimeProfitCents)}`}</span>,
            },
            { label: "Investments", value: <span className="tabular">{investor.counts.investments}</span> },
          ]}
        />
      </Panel>

      <Dialog
        open={f.isOpen}
        onClose={f.close}
        title={`Adjust ${investor.fullName}'s balance`}
        error={f.error}
        onSubmit={f.submit}
        actions={
          <>
            <Button onClick={f.askingCode ? f.back : f.close}>{f.askingCode ? "Back" : "Cancel"}</Button>
            <Button type="submit" tone="primary" busy={f.pending} busyLabel={f.askingCode ? "Checking…" : "Adjusting…"}>
              {f.askingCode ? "Confirm adjustment" : "Adjust balance"}
            </Button>
          </>
        }
      >
        {f.askingCode ? (
          <>
            <CodeInput id="adjust-code" label="Code from your authenticator app" value={f.code} onChange={f.setCode} invalid={Boolean(f.codeError)} describedBy={f.codeError ? "adjust-code-error" : undefined} />
            {f.codeError && (
              <p id="adjust-code-error" className="text-[13px] font-medium text-danger-700">
                {f.codeError}
              </p>
            )}
          </>
        ) : (
          <>
            <p className="text-sm">
              Changes Available only ({formatCents(w.availableCents)} now). The investor&apos;s history shows &ldquo;Adjustment&rdquo; and the amount; the reason stays with admins.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field id="adjust-amount" label="Amount ($)" hint="Add 50.00, or take away -20.00." error={f.fieldErrors.amountCents}>
                <TextInput id="adjust-amount" inputMode="decimal" value={f.values.amount} onChange={(e) => f.setValue("amount", e.target.value)} className="tabular" {...errorProps("adjust-amount", f.fieldErrors.amountCents)} />
              </Field>
              <Field id="adjust-confirm" label="Type it again" error={f.fieldErrors.confirmAmountCents}>
                <TextInput
                  id="adjust-confirm"
                  inputMode="decimal"
                  autoComplete="off"
                  value={f.values.confirmAmount}
                  onChange={(e) => f.setValue("confirmAmount", e.target.value)}
                  className="tabular"
                  {...errorProps("adjust-confirm", f.fieldErrors.confirmAmountCents)}
                />
              </Field>
            </div>
            {summary && <Notice tone="info">{summary}</Notice>}
            <Field id="adjust-reason" label="Reason" hint="Admins only. The investor never sees it." error={f.fieldErrors.reason}>
              <TextArea id="adjust-reason" rows={2} value={f.values.reason} onChange={(e) => f.setValue("reason", e.target.value)} {...errorProps("adjust-reason", f.fieldErrors.reason)} />
            </Field>
          </>
        )}
      </Dialog>
    </div>
  );
}
