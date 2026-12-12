"use client";

import { useSalesData, type useSalesImport } from "@/hooks/sales/useSales";
import { changeText, csvTemplateHref, importSummaryText, rowsToSave, rowsWorthShowing, toInvestorsCents, type SalesInput } from "@/lib/sales/form";
import { isHeld, isLocked, periodLabel } from "@/lib/sales/period";
import { formatCents, formatNumber } from "@/lib/utils/format";
import { Button, CodeInput, DataTable, Dialog, EmptyState, Field, Notice, StatusBadge, TextArea, TextInput, errorProps, type Column } from "@/components/ui";
import { SettlementSummary } from "./SettlementSummary";
import type { SalesInterval, SalesRow } from "@/types/sales";

type Allowed = {
  /** Add and edit periods, upload CSVs (`sales.write`). */
  write: boolean;
  /** "Fix…" on a paid-out period: an owner's request, an admin's direct correction. */
  correct: boolean;
  /** Release a flagged row (`sales.release`, admin). */
  release: boolean;
};

/**
 * The Sales data table and its dialogs (plan, "Sales data"; flows F8, F8a).
 * A period a payout used shows "Fix…" instead of "Edit": it changes only
 * through a correction.
 */
export function SalesData({
  productId,
  rows,
  interval,
  investorSharePercent,
  allowed,
  direct,
  companyId,
  now,
}: {
  productId: string;
  rows: SalesRow[];
  interval: SalesInterval;
  investorSharePercent: number | null;
  allowed: Allowed;
  /** An admin: corrections apply at once, after a preview and a fresh code. */
  direct: boolean;
  companyId?: string;
  now: number;
}) {
  const { notice, entry, upload, fix, release } = useSalesData(productId, { interval, companyId, now, direct });
  const e = entry.form;
  const f = fix.form;

  const columns: Column<SalesRow>[] = [
    { key: "period", header: "Period", cell: (r) => periodLabel(r.period, r.interval) },
    { key: "units", header: "Units", cell: (r) => formatNumber(r.unitsSold), numeric: true },
    { key: "revenue", header: "Revenue", cell: (r) => formatCents(r.revenueCents), numeric: true },
    { key: "profit", header: "Profit", cell: (r) => formatCents(r.profitCents), numeric: true },
    { key: "investors", header: "To investors", cell: (r) => formatCents(toInvestorsCents(r.profitCents, investorSharePercent)), numeric: true, hideOnPhone: true },
    {
      key: "state",
      header: "Paid out?",
      cell: (r) => (
        <span className="flex flex-col items-start gap-1">
          <span>{isLocked(r) ? "Yes" : "No"}</span>
          {r.flag && (
            <StatusBadge tone={isHeld(r) ? "caution" : "success"}>{isHeld(r) ? (r.flag.code === "unit_value_capped" ? "Capped: check" : "Unusual: check") : "Released"}</StatusBadge>
          )}
        </span>
      ),
    },
    {
      key: "actions",
      header: "",
      cell: (r) => (
        <span className="flex flex-wrap justify-end gap-2">
          {isHeld(r) && allowed.release && <Button onClick={() => release.start(r)}>Release</Button>}
          {isLocked(r) ? allowed.correct && <Button onClick={() => fix.start(r)}>Fix…</Button> : allowed.write && <Button onClick={() => entry.startEdit(r)}>Edit</Button>}
        </span>
      ),
      className: "text-right",
    },
  ];


  return (
    <div className="flex flex-col gap-4">
      {allowed.write && (
        <div className="flex flex-wrap items-center gap-2">
          <Button tone="primary" onClick={entry.startAdd}>
            Add data
          </Button>
          <Button onClick={upload.open}>Upload CSV</Button>
          <a href={csvTemplateHref(interval)} download="sales-template.csv" className="text-sm font-medium text-ink-700 underline underline-offset-2 hover:text-ink-900">
            Download the template
          </a>
        </div>
      )}
      {notice && <Notice tone="success">{notice}</Notice>}

      <DataTable
        caption="Sales data, newest first"
        columns={columns}
        rows={rows}
        rowKey={(r) => r.period}
        empty={
          <EmptyState icon="coins" title="No sales data yet" action={allowed.write ? <Button tone="primary" onClick={entry.startAdd}>Add data</Button> : undefined}>
            {allowed.write ? "Add each period's sales, or upload a CSV. Investors see it at once." : "The company hasn't sent any sales data for this period."}
          </EmptyState>
        }
      />

      <Dialog
        open={e.isOpen}
        onClose={e.close}
        title={entry.editing ? `Edit ${periodLabel(entry.editing.period, entry.editing.interval)}` : "Add sales data"}
        error={e.error}
        onSubmit={e.submit}
        actions={
          <>
            <Button onClick={e.close}>Cancel</Button>
            <Button type="submit" tone="primary" busy={e.pending} busyLabel="Saving…">
              Save and publish
            </Button>
          </>
        }
      >
        <p className="text-sm">Investors see it at once, on the Sales tab and the unit value chart.</p>
        {!entry.editing && (
          <Field id="sales-period" label={interval === "1d" ? "Day (6 am to 6 am Bangladesh time)" : "Hour starting (Bangladesh time)"} error={e.fieldErrors.period}>
            <TextInput
              id="sales-period"
              type={interval === "1d" ? "date" : "datetime-local"}
              step={interval === "1h" ? 3600 : undefined}
              value={e.values.period}
              onChange={(ev) => e.setValue("period", ev.target.value)}
              {...errorProps("sales-period", e.fieldErrors.period)}
            />
          </Field>
        )}
        <SalesFields idPrefix="sales" values={e.values} errors={e.fieldErrors} set={(k, v) => e.setValue(k, v)} withStock />
      </Dialog>

      <Dialog
        open={upload.isOpen}
        onClose={upload.close}
        wide
        title={upload.preview ? `Check before saving · ${upload.fileName ?? "CSV"}` : "Upload sales data"}
        error={upload.error}
        actions={
          upload.preview ? (
            <>
              <Button onClick={upload.again}>Upload again</Button>
              <Button tone="primary" onClick={() => void upload.commit()} busy={upload.saving} busyLabel="Saving…" disabled={rowsToSave(upload.preview.summary) === 0}>
                Save {formatNumber(rowsToSave(upload.preview.summary))} {rowsToSave(upload.preview.summary) === 1 ? "row" : "rows"}
              </Button>
            </>
          ) : (
            <>
              <Button onClick={upload.close}>Cancel</Button>
              <Button tone="primary" onClick={() => void upload.check()} busy={upload.checking} busyLabel="Checking…">
                Check the file
              </Button>
            </>
          )
        }
      >
        {upload.preview ? (
          <>
            <p className="text-sm font-medium text-ink-900">{importSummaryText(upload.preview.summary)}</p>
            <ImportRows preview={upload.preview} />
            <p className="text-sm text-ink-500">
              {upload.preview.summary.errors > 0
                ? `Rows with an error are left out. Fix them and upload again, or save the ${formatNumber(rowsToSave(upload.preview.summary))} good rows.`
                : "Nothing is saved until you press Save."}
            </p>
          </>
        ) : (
          <>
            <p className="text-sm">
              One row per {interval === "1d" ? "day" : "hour"}, the hour in Bangladesh time and the day as its UTC date: <code className="text-[13px]">period, unitsSold, revenue, profit, stockInMarket</code>. Money in dollars, like 1405.00. You see every change before anything is saved.
            </p>
            <Field id="sales-file" label="CSV file" hint="UTF-8, up to 5 MB and 10,000 rows.">
              <input id="sales-file" type="file" accept=".csv,text/csv" onChange={upload.choose} className="block w-full text-sm file:mr-4 file:h-11 file:rounded-xl file:border-0 file:bg-mist-100 file:px-4 file:font-medium" />
            </Field>
          </>
        )}
      </Dialog>

      <Dialog
        open={f.isOpen}
        onClose={f.close}
        wide
        title={fix.row ? `${direct ? "Correct" : "Ask to correct"} ${periodLabel(fix.row.period, fix.row.interval)}` : "Correct a period"}
        error={f.error}
        onSubmit={f.submit}
        actions={
          <>
            <Button onClick={f.askingCode ? f.back : f.close}>{f.askingCode ? "Back" : "Cancel"}</Button>
            {f.ready ? (
              <Button type="submit" tone="primary" busy={f.pending} busyLabel={f.askingCode ? "Checking…" : "Sending…"}>
                {f.askingCode ? "Confirm and correct" : direct ? "Apply correction" : "Send request"}
              </Button>
            ) : (
              <Button tone="primary" onClick={() => void f.check()} busy={f.checking} busyLabel="Working it out…">
                Check the effect
              </Button>
            )}
          </>
        }
      >
        {f.askingCode ? (
          <>
            <CodeInput id="fix-code" label="Code from your authenticator app" value={f.code} onChange={f.setCode} invalid={Boolean(f.codeError)} describedBy={f.codeError ? "fix-code-error" : undefined} />
            {f.codeError && (
              <p id="fix-code-error" className="text-[13px] font-medium text-danger-700">
                {f.codeError}
              </p>
            )}
          </>
        ) : (
          <>
            <p className="text-sm">
              A payout already used this period.{" "}
              {direct
                ? "Correcting it settles every payout that used it: investors paid too little get the difference; too much is taken back only from what they have available now."
                : "An admin checks who was paid too much or too little, then decides. You get an email."}
            </p>
            {fix.row && (
              <p className="text-sm text-ink-500 tabular">
                Now: {formatNumber(fix.row.unitsSold)} units · {formatCents(fix.row.revenueCents)} revenue · {formatCents(fix.row.profitCents)} profit
              </p>
            )}
            <SalesFields idPrefix="fix" values={f.values} errors={f.fieldErrors} set={(k, v) => f.setValue(k, v)} />
            <Field id="fix-reason" label="Reason" hint={direct ? "Goes in the audit log." : "An admin reads this."} error={f.fieldErrors.reason}>
              <TextArea id="fix-reason" rows={2} value={f.values.reason} onChange={(ev) => f.setValue("reason", ev.target.value)} {...errorProps("fix-reason", f.fieldErrors.reason)} />
            </Field>
            {f.preview && <SettlementSummary preview={f.preview} />}
          </>
        )}
      </Dialog>

      <Dialog
        open={release.form.isOpen}
        onClose={release.form.close}
        title={release.row ? `Release ${periodLabel(release.row.period, release.row.interval)}?` : "Release?"}
        error={release.form.error}
        onSubmit={release.form.submit}
        actions={
          <>
            <Button onClick={release.form.close}>Keep it held</Button>
            <Button type="submit" tone="primary" busy={release.form.pending} busyLabel="Releasing…">
              Use for payouts
            </Button>
          </>
        }
      >
        {release.row?.flag && <p className="rounded-xl border border-caution-700/25 bg-caution-50 px-4 py-3 text-sm text-caution-700">{release.row.flag.message}</p>}
        <p className="text-sm">The numbers stay as they are. Payouts waiting for this period go ahead with them. If they&apos;re wrong, correct them instead.</p>
        <Field id="release-reason" label="Reason" hint="Goes in the audit log." error={release.form.fieldErrors.reason}>
          <TextArea id="release-reason" rows={2} value={release.form.values.reason} onChange={(ev) => release.form.setValue("reason", ev.target.value)} {...errorProps("release-reason", release.form.fieldErrors.reason)} />
        </Field>
      </Dialog>
    </div>
  );
}

/** Units, revenue, profit (and stock): keyed like the API's fields so its 422 lands next to the right box. */
function SalesFields({
  idPrefix,
  values,
  errors,
  set,
  withStock = false,
}: {
  idPrefix: string;
  values: SalesInput;
  errors: Record<string, string>;
  set: (key: keyof SalesInput, value: string) => void;
  withStock?: boolean;
}) {
  const field = (key: keyof SalesInput, errorKey: string, label: string, hint?: string) => (
    <Field id={`${idPrefix}-${key}`} label={label} hint={hint} error={errors[errorKey]}>
      <TextInput id={`${idPrefix}-${key}`} inputMode="decimal" value={values[key]} onChange={(ev) => set(key, ev.target.value)} className="tabular" {...errorProps(`${idPrefix}-${key}`, errors[errorKey])} />
    </Field>
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {field("unitsSold", "unitsSold", "Units sold")}
      {field("revenue", "revenueCents", "Revenue ($)")}
      {field("profit", "profitCents", "Profit ($)", "A loss starts with a minus: -12.50.")}
      {withStock && field("stockInMarket", "stockInMarket", "Stock in the market (optional)")}
    </div>
  );
}

function ImportRows({ preview }: { preview: NonNullable<ReturnType<typeof useSalesImport>["preview"]> }) {
  const rows = rowsWorthShowing(preview.rows);
  if (rows.length === 0) return <p className="text-sm text-ink-500">Every row is new and looks normal.</p>;
  return (
    <ul className="max-h-72 divide-y divide-mist-200 overflow-y-auto rounded-xl border border-mist-200 text-sm">
      {rows.map((r) => (
        <li key={r.row} className="flex gap-3 px-4 py-2.5">
          <span aria-hidden="true" className={r.action === "error" ? "font-semibold text-danger-700" : r.message ? "font-semibold text-caution-700" : "text-ink-500"}>
            {r.action === "error" ? "✕" : r.message ? "⚠" : "~"}
          </span>
          <span className="min-w-0">
            <span className="font-medium text-ink-900">Row {formatNumber(r.row)}</span>
            <span className="sr-only">{r.action === "error" ? " (error)" : r.message ? " (check)" : " (changes)"}</span>{" "}
            {r.action === "change" && !r.message ? changeText(r) : r.message}
            {r.action === "change" && r.message && changeText(r) && <span className="block text-ink-500">{changeText(r)}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

export type { Allowed as SalesAllowed };
