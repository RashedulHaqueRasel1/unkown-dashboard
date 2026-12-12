"use client";

import { CodeStepFields } from "@/components/shared/StepUpParts";
import { Button, Dialog, Field, Notice, TextArea, TextInput, errorProps } from "@/components/ui";
import { useRoundMoney } from "@/hooks/products/useRound";
import { ROUND_MONEY, type RoundMoneyKind } from "@/lib/products/round";

type Form = ReturnType<typeof useRoundMoney>;

function MoneyDialog({ form, kind, companyName, intro }: { form: Form; kind: RoundMoneyKind; companyName: string; intro: string }) {
  const id = `round-${kind}`;
  const f = form.fieldErrors;
  return (
    <Dialog
      open={form.isOpen}
      onClose={form.close}
      wide
      title={`${ROUND_MONEY[kind].title}: ${companyName}`}
      error={form.error}
      onSubmit={form.submit}
      actions={
        <>
          <Button onClick={form.askingCode ? form.back : form.close}>{form.askingCode ? "Back" : "Cancel"}</Button>
          <Button type="submit" tone="primary" busy={form.pending} busyLabel={form.askingCode ? "Checking…" : "Recording…"}>
            {form.askingCode ? "Confirm" : ROUND_MONEY[kind].button}
          </Button>
        </>
      }
    >
      {form.askingCode ? (
        <CodeStepFields id={`${id}-code`} form={form} />
      ) : (
        <>
          <p className="text-sm">{intro}</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id={`${id}-amount`} label="Amount in dollars" error={f.amount}>
              <TextInput id={`${id}-amount`} inputMode="decimal" className="tabular" value={form.values.amount} onChange={(e) => form.setValue("amount", e.target.value)} {...errorProps(`${id}-amount`, f.amount)} />
            </Field>
            {kind === "repayment" && (
              <Field id={`${id}-on`} label="Date" error={f.receivedOn}>
                <TextInput id={`${id}-on`} type="date" value={form.values.receivedOn} onChange={(e) => form.setValue("receivedOn", e.target.value)} {...errorProps(`${id}-on`, f.receivedOn)} />
              </Field>
            )}
          </div>
          <Field id={`${id}-reference`} label="Receipt or note (optional)" hint="Cash: a receipt number, or who handed it over." error={f.reference}>
            <TextInput id={`${id}-reference`} className="font-mono text-[13px]" value={form.values.reference} onChange={(e) => form.setValue("reference", e.target.value)} {...errorProps(`${id}-reference`, f.reference)} />
          </Field>
          <Field id={`${id}-reason`} label={kind === "release" ? "Note" : "Note (optional)"} hint="Goes in the audit log." error={f.reason}>
            <TextArea id={`${id}-reason`} rows={2} value={form.values.reason} onChange={(e) => form.setValue("reason", e.target.value)} {...errorProps(`${id}-reason`, f.reason)} />
          </Field>
        </>
      )}
    </Dialog>
  );
}

/**
 * An admin's buttons on a funding round (A125, A126). Low risk: send what was
 * raised once funding closes, then record the company paying it back with the
 * return. High risk: the company pays in what the slots' profits need; only
 * what is left over can be sent to it.
 */
export function RoundMoneyActions({ productId, companyName, low, now }: { productId: string; companyName: string; low: boolean; now: number }) {
  const release = useRoundMoney(productId, "release", now);
  const repay = useRoundMoney(productId, "repayment", now);
  const notice = release.notice ?? repay.notice;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button tone="primary" onClick={release.open} className="min-h-11">
          Pay
        </Button>
        <Button onClick={repay.open} className="min-h-11">
          Add dollars
        </Button>
      </div>
      {notice && <Notice tone="success">{notice}</Notice>}
      <MoneyDialog
        form={release}
        kind="release"
        companyName={companyName}
        intro={
          low
            ? "Hand the company the cash, then record it here. All money stays in the admin wallet; this lowers what the admin holds for this round. It can be paid once funding has closed, up to what the round holds."
            : "Only what is left after the running slots' profits can be paid: the investors' money stays in the admin wallet until their slot ends."
        }
      />
      <MoneyDialog
        form={repay}
        kind="repayment"
        companyName={companyName}
        intro="Record cash the company gave the admin: money paid back, its own money, or a debt paid off. It goes to the admin wallet for this round; anything beyond what investors are owed pays back the reserve fund first."
      />
    </div>
  );
}
