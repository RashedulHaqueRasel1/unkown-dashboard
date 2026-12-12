"use client";

import { CodeStepFields } from "@/components/shared/StepUpParts";
import { useFeeChange } from "@/hooks/settings/useFeesRules";
import { FEES, formatPercent } from "@/lib/settings/fees";
import { Button, DataTable, Dialog, Facts, Field, LocalTime, Notice, Panel, Select, TextArea, TextInput, errorProps, type Column } from "@/components/ui";
import type { FeeChange, FeeSettings as Fees } from "@/types/settings";

/**
 * Settings → Fees (flow F16, A108): the rates now, a change waiting to
 * start, and every change so far. A new rate applies only to investments
 * and withdrawals started after it begins.
 */
export function FeeSettings({ settings, now }: { settings: Fees; now: number }) {
  const { notice, form: f } = useFeeChange(settings, now);
  const { current, scheduled } = settings;
  const history: Column<FeeChange>[] = [
    { key: "from", header: "From", cell: (c) => <LocalTime iso={c.effectiveFrom} /> },
    { key: "tx", header: "Transaction", cell: (c) => formatPercent(c.transactionFeePercent), numeric: true },
    { key: "wd", header: "Withdrawal", cell: (c) => formatPercent(c.withdrawalFeePercent), numeric: true },
    { key: "by", header: "By", cell: (c) => c.setBy?.name ?? "—", hideOnPhone: true },
    { key: "why", header: "Reason", cell: (c) => <span className="text-ink-700">{c.reason ?? "—"}</span>, hideOnPhone: true },
  ];

  return (
    <Panel title="Fees" actions={<Button onClick={f.open}>Change fees</Button>}>
      <div className="flex flex-col gap-4">
        {notice && <Notice tone="success">{notice}</Notice>}
        <Facts
          items={[
            { label: "Transaction fee", value: `${formatPercent(current.transactionFeePercent)} of the profit at payout` },
            { label: "Withdrawal fee", value: `${formatPercent(current.withdrawalFeePercent)} of the profit part of a withdrawal` },
            { label: "Since", value: current.effectiveFrom ? <LocalTime iso={current.effectiveFrom} /> : "Launch rates, never changed" },
            { label: "Network fee", value: "Set per coin and network below. Always paid by the investor." },
          ]}
        />
        {scheduled && (
          <Notice tone="caution">
            From <LocalTime iso={scheduled.effectiveFrom} />: transaction fee {formatPercent(scheduled.transactionFeePercent)}, withdrawal fee {formatPercent(scheduled.withdrawalFeePercent)}. Investments
            started before then keep their rate.
          </Notice>
        )}
        {settings.history.length > 0 && (
          <details className="text-sm">
            <summary className="min-h-11 cursor-pointer py-2 font-medium text-ink-900">Earlier rates ({settings.history.length})</summary>
            <DataTable caption="Fee changes" columns={history} rows={settings.history} rowKey={(c) => `${c.effectiveFrom}-${c.transactionFeePercent}-${c.withdrawalFeePercent}`} empty={null} />
          </details>
        )}
      </div>

      <Dialog
        open={f.isOpen}
        onClose={f.close}
        title="Change fees"
        error={f.error}
        onSubmit={f.submit}
        actions={
          <>
            <Button onClick={f.askingCode ? f.back : f.close}>{f.askingCode ? "Back" : "Cancel"}</Button>
            <Button type="submit" tone="primary" busy={f.pending} busyLabel={f.askingCode ? "Checking…" : "Saving…"}>
              {f.askingCode ? "Confirm" : "Save fees"}
            </Button>
          </>
        }
      >
        {f.askingCode ? (
          <CodeStepFields id="fees-code" form={f} />
        ) : (
          <>
            <p className="text-sm">Only investments and withdrawals started after the change pay the new rates. Running investments keep theirs.</p>
            {FEES.map((fee) => (
              <Field key={fee.key} id={`fees-${fee.key}`} label={`${fee.label}, in %`} hint={fee.explain} error={f.fieldErrors[fee.key]}>
                <TextInput
                  id={`fees-${fee.key}`}
                  inputMode="decimal"
                  value={f.values[fee.key]}
                  onChange={(e) => f.setValue(fee.key, e.target.value)}
                  className="tabular"
                  {...errorProps(`fees-${fee.key}`, f.fieldErrors[fee.key])}
                />
              </Field>
            ))}
            <Field id="fees-starts" label="Starts">
              <Select id="fees-starts" value={f.values.starts} onChange={(e) => f.setValue("starts", e.target.value === "now" ? "now" : "later")}>
                <option value="later">On a later day, at 00:00 Bangladesh time</option>
                <option value="now">Now</option>
              </Select>
            </Field>
            {f.values.starts === "later" && (
              <Field id="fees-date" label="Day it starts" error={f.fieldErrors.startDate}>
                <TextInput id="fees-date" type="date" value={f.values.startDate} onChange={(e) => f.setValue("startDate", e.target.value)} {...errorProps("fees-date", f.fieldErrors.startDate)} />
              </Field>
            )}
            <Field id="fees-reason" label="Reason" hint="Goes in the audit log." error={f.fieldErrors.reason}>
              <TextArea id="fees-reason" rows={2} value={f.values.reason} onChange={(e) => f.setValue("reason", e.target.value)} {...errorProps("fees-reason", f.fieldErrors.reason)} />
            </Field>
          </>
        )}
      </Dialog>
    </Panel>
  );
}
