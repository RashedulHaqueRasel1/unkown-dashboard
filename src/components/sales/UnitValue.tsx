"use client";

import { useCandleEdit, useFormula, useRecalculate } from "@/hooks/sales/useUnitValue";
import { FORMULA_TYPES, INTERVALS, formatUnitValue, formulaLabel, intervalLabel } from "@/lib/sales/formula";
import { periodLabel } from "@/lib/sales/period";
import { Button, CodeInput, DataTable, Dialog, EmptyState, Facts, Field, LocalTime, Notice, Panel, Select, StatusBadge, TextArea, TextInput, errorProps, type Column } from "@/components/ui";
import { UnitValueChart } from "./Charts";
import { SettlementSummary } from "./SettlementSummary";
import type { AdminCandle, UnitValueFormula } from "@/types/sales";
import type { ReactNode } from "react";

type CodeStep = { askingCode: boolean; code: string; setCode: (code: string) => void; codeError: string | null };

/** The code boxes a dialog shows instead of its fields once the API asks for a fresh code. */
function CodeStepFields({ id, form }: { id: string; form: CodeStep }) {
  return (
    <>
      <CodeInput id={id} label="Code from your authenticator app" value={form.code} onChange={form.setCode} invalid={Boolean(form.codeError)} describedBy={form.codeError ? `${id}-error` : undefined} />
      {form.codeError && (
        <p id={`${id}-error`} className="text-[13px] font-medium text-danger-700">
          {form.codeError}
        </p>
      )}
    </>
  );
}

type Previewed = CodeStep & {
  close: () => void;
  back: () => void;
  ready: boolean;
  pending: boolean;
  checking: boolean;
  check: () => Promise<unknown>;
};

/** Cancel/Back, then "Check the effect" until a preview exists, then the real button. */
function PreviewActions({ form, apply }: { form: Previewed; apply: string }) {
  return (
    <>
      <Button onClick={form.askingCode ? form.back : form.close}>{form.askingCode ? "Back" : "Cancel"}</Button>
      {form.ready ? (
        <Button type="submit" tone="primary" busy={form.pending} busyLabel={form.askingCode ? "Checking…" : "Saving…"}>
          {form.askingCode ? `Confirm: ${apply.toLowerCase()}` : apply}
        </Button>
      ) : (
        <Button tone="primary" onClick={() => void form.check()} busy={form.checking} busyLabel="Working it out…">
          Check the effect
        </Button>
      )}
    </>
  );
}

function SettleChoice({ id, value, error, onChange, children }: { id: string; value: string; error?: string; onChange: (v: "" | "yes" | "no") => void; children: ReactNode }) {
  return (
    <Field id={id} label="Payouts that used it" hint={children} error={error}>
      <Select id={id} value={value} onChange={(e) => onChange(e.target.value as "" | "yes" | "no")} {...errorProps(id, error)}>
        <option value="">Choose…</option>
        <option value="yes">Settle them: pay the difference, take back what is available</option>
        <option value="no">Change the chart only</option>
      </Select>
    </Field>
  );
}

/**
 * The unit value on the Sales data tab (flows F8, F8b): the formula (an
 * admin edits it), the candles (an admin edits one by hand), and
 * "Recalculate from sales". A company sees the same, without the buttons.
 */
export function UnitValue({
  productId,
  formula,
  candles,
  admin,
  marginSet,
  now,
  range,
}: {
  productId: string;
  formula: UnitValueFormula;
  candles: AdminCandle[];
  /** `unit_value.edit`: the buttons. */
  admin: boolean;
  marginSet: boolean;
  now: number;
  range: { from: string; to: string };
}) {
  const f = useFormula(productId, formula, { marginSet, now });
  const edit = useCandleEdit(productId);
  const recalc = useRecalculate(productId, range);
  const ff = f.form;
  const ce = edit.form;
  const rc = recalc.form;
  const newest = [...candles].sort((a, b) => Date.parse(b.t) - Date.parse(a.t)).slice(0, 48);

  const columns: Column<AdminCandle>[] = [
    { key: "t", header: "Period", cell: (c) => periodLabel(c.t, formula.interval) },
    { key: "o", header: "Open", cell: (c) => formatUnitValue(c.o), numeric: true, hideOnPhone: true },
    { key: "h", header: "High", cell: (c) => formatUnitValue(c.h), numeric: true, hideOnPhone: true },
    { key: "l", header: "Low", cell: (c) => formatUnitValue(c.l), numeric: true, hideOnPhone: true },
    { key: "c", header: "Close", cell: (c) => formatUnitValue(c.c), numeric: true },
    {
      key: "source",
      header: "Source",
      cell: (c) => (
        <span className="flex flex-wrap gap-1">
          <StatusBadge tone={c.source === "manual" ? "caution" : "neutral"}>{c.source === "manual" ? `By hand${c.editedBy ? `, ${c.editedBy.name}` : ""}` : "Formula"}</StatusBadge>
          {c.usedInPayouts && <StatusBadge tone="neutral">Paid out</StatusBadge>}
        </span>
      ),
    },
    ...(admin ? [{ key: "edit", header: "", cell: (c: AdminCandle) => <Button onClick={() => edit.start(c)}>Edit</Button>, className: "text-right" }] : []),
  ];

  return (
    <>
      <Panel title="Unit value formula" actions={admin ? <Button onClick={ff.open}>Edit</Button> : undefined}>
        {f.notice && (
          <div className="mb-4">
            <Notice tone="success">{f.notice}</Notice>
          </div>
        )}
        <Facts
          items={[
            { label: "Type", value: formulaLabel(formula.type) },
            { label: "Candle", value: intervalLabel(formula.interval) },
            { label: "Starting unit value", value: <span className="tabular">{formatUnitValue(formula.startUnitValue)}</span> },
            { label: "Most it moves per period", value: <span className="tabular">{formula.maxChangePercent}%</span> },
            { label: "In use since", value: <LocalTime iso={formula.effectiveFrom} /> },
          ]}
        />
        {!admin && <p className="mt-4 text-sm text-ink-500">An admin sets how the unit value is worked out from your sales. You can see it, not change it.</p>}
        {formula.history.length > 1 && (
          <details className="mt-4 text-sm">
            <summary className="cursor-pointer font-medium text-ink-900">Earlier formulas ({formula.history.length - 1})</summary>
            <ul className="mt-2 flex flex-col gap-2">
              {formula.history.slice(0, -1).map((h) => (
                <li key={h.effectiveFrom} className="text-ink-700">
                  {formulaLabel(h.type)}, {intervalLabel(h.interval).toLowerCase()}, from <LocalTime iso={h.effectiveFrom} /> · {h.setBy.name}: “{h.reason}”
                </li>
              ))}
            </ul>
          </details>
        )}
      </Panel>

      <Panel title="Unit value" actions={admin ? <Button onClick={rc.open}>Recalculate from sales</Button> : undefined}>
        <div className="flex flex-col gap-4">
          {recalc.notice && <Notice tone="success">{recalc.notice}</Notice>}
          <UnitValueChart candles={[...candles].sort((a, b) => Date.parse(a.t) - Date.parse(b.t))} label={`Unit value, last ${candles.length} periods.`} />
          <DataTable caption="Unit value candles, newest first" columns={columns} rows={newest} rowKey={(c) => c.t} empty={<EmptyState icon="chart" title="No candles yet">Candles start when the campaign opens.</EmptyState>} />
        </div>
      </Panel>

      <Dialog open={ff.isOpen} onClose={ff.close} wide title="Change the unit value formula" error={ff.error} onSubmit={ff.submit} actions={<PreviewActions form={ff} apply="Save formula" />}>
        {ff.askingCode ? (
          <CodeStepFields id="formula-code" form={ff} />
        ) : (
          <>
            <p className="text-sm">Only candles from the start time on use it. Earlier candles stay as they are, so the chart doesn&apos;t jump.</p>
            <Field id="formula-type" label="How it's worked out" hint={FORMULA_TYPES.find((t) => t.value === ff.values.type)?.hint} error={ff.fieldErrors.type}>
              <Select id="formula-type" value={ff.values.type} onChange={(e) => ff.setValue("type", e.target.value as typeof ff.values.type)} {...errorProps("formula-type", ff.fieldErrors.type)}>
                {FORMULA_TYPES.map((t) => (
                  <option key={t.value} value={t.value} disabled={t.value === "revenue_based" && !marginSet}>
                    {t.label}
                    {t.value === "revenue_based" && !marginSet ? " (set the margin first)" : ""}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="formula-interval" label="One candle" error={ff.fieldErrors.interval}>
                <Select id="formula-interval" value={ff.values.interval} onChange={(e) => f.setInterval(e.target.value as typeof ff.values.interval)}>
                  {INTERVALS.map((i) => (
                    <option key={i.value} value={i.value}>
                      {i.label}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field id="formula-max" label="Most it moves per period (%)" hint="Above this, the limit is used and payouts wait for a check." error={ff.fieldErrors.maxChangePercent}>
                <TextInput id="formula-max" inputMode="decimal" className="tabular" value={ff.values.maxChangePercent} onChange={(e) => ff.setValue("maxChangePercent", e.target.value)} {...errorProps("formula-max", ff.fieldErrors.maxChangePercent)} />
              </Field>
              <Field id="formula-start" label="Starting unit value" hint="Only used before the campaign opens." error={ff.fieldErrors.startUnitValue}>
                <TextInput id="formula-start" inputMode="decimal" className="tabular" value={ff.values.startUnitValue} onChange={(e) => ff.setValue("startUnitValue", e.target.value)} {...errorProps("formula-start", ff.fieldErrors.startUnitValue)} />
              </Field>
              <Field id="formula-from" label="Starts (UTC)" error={ff.fieldErrors.effectiveFrom}>
                <TextInput id="formula-from" type="datetime-local" value={ff.values.effectiveFrom} onChange={(e) => ff.setValue("effectiveFrom", e.target.value)} {...errorProps("formula-from", ff.fieldErrors.effectiveFrom)} />
              </Field>
            </div>
            <Field id="formula-reason" label="Reason" hint="Goes in the audit log." error={ff.fieldErrors.reason}>
              <TextArea id="formula-reason" rows={2} value={ff.values.reason} onChange={(e) => ff.setValue("reason", e.target.value)} {...errorProps("formula-reason", ff.fieldErrors.reason)} />
            </Field>
            {ff.preview && (
              <div className="flex flex-col gap-2">
                <p className="text-sm font-medium text-ink-900">The last 30 days, both ways</p>
                <UnitValueChart candles={ff.preview.current} compare={ff.preview.proposed} label="Unit value over the last 30 days with the current formula and the proposed one." />
                <p className="text-sm">
                  {ff.preview.runningInvestmentsAffected === 0
                    ? "No running investments are affected."
                    : `${ff.preview.runningInvestmentsAffected} running ${ff.preview.runningInvestmentsAffected === 1 ? "investment pays" : "investments pay"} out with the unit value the new formula works out.`}
                </p>
              </div>
            )}
          </>
        )}
      </Dialog>

      <Dialog
        open={ce.isOpen}
        onClose={ce.close}
        wide
        title={edit.candle ? `Edit the candle for ${periodLabel(edit.candle.t, formula.interval)}` : "Edit a candle"}
        error={ce.error}
        onSubmit={ce.submit}
        actions={<PreviewActions form={ce} apply="Save candle" />}
      >
        {ce.askingCode ? (
          <CodeStepFields id="candle-code" form={ce} />
        ) : (
          <>
            <p className="text-sm">The next candle opens where this one closes. New sales don&apos;t overwrite it; only a recalculation does.</p>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {(["o", "h", "l", "c"] as const).map((k) => (
                <Field key={k} id={`candle-${k}`} label={{ o: "Open", h: "High", l: "Low", c: "Close" }[k]} error={ce.fieldErrors[k]}>
                  <TextInput id={`candle-${k}`} inputMode="decimal" className="tabular" value={ce.values[k]} onChange={(e) => ce.setValue(k, e.target.value)} {...errorProps(`candle-${k}`, ce.fieldErrors[k])} />
                </Field>
              ))}
            </div>
            {edit.candle?.usedInPayouts && (
              <SettleChoice id="candle-settle" value={ce.values.settlePayouts} error={ce.fieldErrors.settlePayouts} onChange={(v) => ce.setValue("settlePayouts", v)}>
                An investment started or ended on this candle and has paid out.
              </SettleChoice>
            )}
            <Field id="candle-reason" label="Reason" hint="Goes in the audit log, with the old and new numbers." error={ce.fieldErrors.reason}>
              <TextArea id="candle-reason" rows={2} value={ce.values.reason} onChange={(e) => ce.setValue("reason", e.target.value)} {...errorProps("candle-reason", ce.fieldErrors.reason)} />
            </Field>
            {ce.preview && <SettlementSummary preview={ce.preview.preview} />}
          </>
        )}
      </Dialog>

      <Dialog open={rc.isOpen} onClose={rc.close} wide title="Recalculate from sales" error={rc.error} onSubmit={rc.submit} actions={<PreviewActions form={rc} apply="Recalculate" />}>
        {rc.askingCode ? (
          <CodeStepFields id="recalc-code" form={rc} />
        ) : (
          <>
            <p className="text-sm">Every candle in the range is worked out again with the formula in force, replacing candles edited by hand.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="recalc-from" label="From (UTC)" error={rc.fieldErrors.from}>
                <TextInput id="recalc-from" type="datetime-local" value={rc.values.from} onChange={(e) => rc.setValue("from", e.target.value)} {...errorProps("recalc-from", rc.fieldErrors.from)} />
              </Field>
              <Field id="recalc-to" label="To (UTC)" error={rc.fieldErrors.to}>
                <TextInput id="recalc-to" type="datetime-local" value={rc.values.to} onChange={(e) => rc.setValue("to", e.target.value)} {...errorProps("recalc-to", rc.fieldErrors.to)} />
              </Field>
            </div>
            <SettleChoice id="recalc-settle" value={rc.values.settlePayouts} error={rc.fieldErrors.settlePayouts} onChange={(v) => rc.setValue("settlePayouts", v)}>
              Investments that started or ended in this range and have paid out.
            </SettleChoice>
            <Field id="recalc-reason" label="Reason" hint="Goes in the audit log." error={rc.fieldErrors.reason}>
              <TextArea id="recalc-reason" rows={2} value={rc.values.reason} onChange={(e) => rc.setValue("reason", e.target.value)} {...errorProps("recalc-reason", rc.fieldErrors.reason)} />
            </Field>
            {rc.preview && <SettlementSummary preview={rc.preview.preview} />}
          </>
        )}
      </Dialog>
    </>
  );
}
