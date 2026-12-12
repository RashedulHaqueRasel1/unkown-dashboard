"use client";

import { CodeStepFields } from "@/components/shared/StepUpParts";
import { Button, Dialog, Field, Select, TextArea, TextInput, errorProps } from "@/components/ui";
import type { useExpense } from "@/hooks/overview/useExpense";
import { EXPENSE_CATEGORIES, EXPENSE_SOURCES, isExpenseCategory, isExpenseSource } from "@/lib/overview/expense";
import type { ExpenseCategory, ExpenseSource } from "@/types/overview";

const ID = "expense";

/** "Add expense": what the platform spent, from which account, on which day, then the 2-step code. */
export function ExpenseDialog({ form: f }: { form: ReturnType<typeof useExpense>["form"] }) {
  return (
    <Dialog
      open={f.isOpen}
      onClose={f.close}
      title="Add an expense"
      error={f.error}
      onSubmit={f.submit}
      actions={
        <>
          <Button onClick={f.askingCode ? f.back : f.close}>{f.askingCode ? "Back" : "Cancel"}</Button>
          <Button type="submit" tone="primary" busy={f.pending} busyLabel={f.askingCode ? "Checking…" : "Recording…"}>
            {f.askingCode ? "Confirm" : "Record expense"}
          </Button>
        </>
      }
    >
      {f.askingCode ? (
        <CodeStepFields id={`${ID}-code`} form={f} />
      ) : (
        <>
          <p className="text-sm">Record money the platform paid: servers, salaries, marketing and the like. It comes off the account you choose and shows in Income and costs. A mistake is undone by reversing it on Treasury.</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id={`${ID}-amount`} label="Amount in dollars" error={f.fieldErrors.amount}>
              <TextInput id={`${ID}-amount`} inputMode="decimal" value={f.values.amount} onChange={(e) => f.setValue("amount", e.target.value)} className="tabular" {...errorProps(`${ID}-amount`, f.fieldErrors.amount)} />
            </Field>
            <Field id={`${ID}-day`} label="Paid on" error={f.fieldErrors.spentOn}>
              <TextInput id={`${ID}-day`} type="date" value={f.values.spentOn} onChange={(e) => f.setValue("spentOn", e.target.value)} {...errorProps(`${ID}-day`, f.fieldErrors.spentOn)} />
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id={`${ID}-category`} label="Category" error={f.fieldErrors.category}>
              <Select id={`${ID}-category`} value={f.values.category} onChange={(e) => isExpenseCategory(e.target.value) && f.setValue("category", e.target.value)}>
                {(Object.keys(EXPENSE_CATEGORIES) as ExpenseCategory[]).map((c) => (
                  <option key={c} value={c}>
                    {EXPENSE_CATEGORIES[c]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id={`${ID}-from`} label="Paid from" error={f.fieldErrors.paidFrom}>
              <Select id={`${ID}-from`} value={f.values.paidFrom} onChange={(e) => isExpenseSource(e.target.value) && f.setValue("paidFrom", e.target.value)}>
                {(Object.keys(EXPENSE_SOURCES) as ExpenseSource[]).map((s) => (
                  <option key={s} value={s}>
                    {EXPENSE_SOURCES[s]}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field id={`${ID}-reference`} label="Reference (optional)" hint="An invoice number or a transfer hash." error={f.fieldErrors.reference}>
            <TextInput id={`${ID}-reference`} value={f.values.reference} onChange={(e) => f.setValue("reference", e.target.value)} {...errorProps(`${ID}-reference`, f.fieldErrors.reference)} />
          </Field>
          <Field id={`${ID}-reason`} label="What it was for" hint="Goes in the audit log." error={f.fieldErrors.reason}>
            <TextArea id={`${ID}-reason`} rows={2} value={f.values.reason} onChange={(e) => f.setValue("reason", e.target.value)} {...errorProps(`${ID}-reason`, f.fieldErrors.reason)} />
          </Field>
        </>
      )}
    </Dialog>
  );
}
