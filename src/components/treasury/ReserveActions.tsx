"use client";

import { CodeStepFields } from "@/components/shared/StepUpParts";
import { useReserveMove } from "@/hooks/treasury/useTreasury";
import { RESERVE_MOVES } from "@/lib/treasury/labels";
import { Button, Dialog, Field, Notice, Select, TextArea, TextInput, errorProps } from "@/components/ui";
import type { ReserveMoveKind } from "@/types/treasury";

const BY_TX = "Send USDT from your own wallet to one of our addresses on the Wallet page, then paste the transaction ID. We check it on the chain and add exactly what arrived. Without a TXID the reserve doesn't grow, so it always matches what the wallets hold.";

const EXPLAIN: Record<ReserveMoveKind, string> = {
  top_up: "Record money the platform owner added to the reserve fund's wallet.",
  withdraw: "Record money taken out of the reserve fund's wallet. It can't take the fund below zero.",
  revenue_transfer: "Move fees the platform earned into the reserve fund, or record them paid out of the platform.",
};

/** "Add to reserve", "Take out of reserve" and "Move revenue" on Treasury (A117 to A119): one row of buttons, then what was recorded. */
export function ReserveActions({ byTx = false }: { byTx?: boolean }) {
  const moves = [
    { kind: "top_up" as const, move: useReserveMove("top_up", byTx) },
    { kind: "withdraw" as const, move: useReserveMove("withdraw") },
    { kind: "revenue_transfer" as const, move: useReserveMove("revenue_transfer") },
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {moves.map(({ kind, move }) => (
          <Button key={kind} tone={kind === "top_up" ? "primary" : "secondary"} onClick={move.form.open} className="min-h-11">
            {RESERVE_MOVES[kind].button}
          </Button>
        ))}
      </div>
      {moves.map(({ kind, move }) => move.notice && <Notice key={kind} tone="success">{move.notice}</Notice>)}
      {moves.map(({ kind, move }) => (
        <ReserveDialog key={kind} kind={kind} form={move.form} byTx={byTx && kind === "top_up"} />
      ))}
    </div>
  );
}

function ReserveDialog({ kind, form: f, byTx }: { kind: ReserveMoveKind; form: ReturnType<typeof useReserveMove>["form"]; byTx: boolean }) {
  const move = RESERVE_MOVES[kind];
  const id = `reserve-${kind}`;
  return (
    <Dialog
      open={f.isOpen}
      onClose={f.close}
      title={move.title}
      error={f.error}
      onSubmit={f.submit}
      actions={
        <>
          <Button onClick={f.askingCode ? f.back : f.close}>{f.askingCode ? "Back" : "Cancel"}</Button>
          <Button type="submit" tone="primary" busy={f.pending} busyLabel={f.askingCode ? "Checking…" : "Recording…"}>
            {f.askingCode ? "Confirm" : move.button}
          </Button>
        </>
      }
    >
      {f.askingCode ? (
        <CodeStepFields id={`${id}-code`} form={f} />
      ) : byTx ? (
        <>
          <p className="text-sm">{BY_TX}</p>
          <Field id={`${id}-network`} label="Network" error={f.fieldErrors.network}>
            <Select id={`${id}-network`} value={f.values.network} onChange={(e) => f.setValue("network", e.target.value === "BEP20" ? "BEP20" : "TRC20")}>
              <option value="TRC20">TRON (TRC-20)</option>
              <option value="BEP20">BNB Smart Chain (BEP-20)</option>
            </Select>
          </Field>
          <Field id={`${id}-tx`} label="Transaction ID (TXID)" error={f.fieldErrors.txHash}>
            <TextInput id={`${id}-tx`} autoComplete="off" spellCheck={false} value={f.values.txHash} onChange={(e) => f.setValue("txHash", e.target.value.trim())} className="font-mono" {...errorProps(`${id}-tx`, f.fieldErrors.txHash)} />
          </Field>
          <Field id={`${id}-reason`} label="Reason" hint="Goes in the audit log." error={f.fieldErrors.reason}>
            <TextArea id={`${id}-reason`} rows={2} value={f.values.reason} onChange={(e) => f.setValue("reason", e.target.value)} {...errorProps(`${id}-reason`, f.fieldErrors.reason)} />
          </Field>
        </>
      ) : (
        <>
          <p className="text-sm">{EXPLAIN[kind]}</p>
          <Field id={`${id}-amount`} label="Amount in dollars" error={f.fieldErrors.amount}>
            <TextInput id={`${id}-amount`} inputMode="decimal" value={f.values.amount} onChange={(e) => f.setValue("amount", e.target.value)} className="tabular" {...errorProps(`${id}-amount`, f.fieldErrors.amount)} />
          </Field>
          {kind === "revenue_transfer" && (
            <Field id={`${id}-to`} label="Where it goes">
              <Select id={`${id}-to`} value={f.values.to} onChange={(e) => f.setValue("to", e.target.value === "outside" ? "outside" : "reserve_fund")}>
                <option value="reserve_fund">Into the reserve fund</option>
                <option value="outside">Out of the platform</option>
              </Select>
            </Field>
          )}
          <Field id={`${id}-reference`} label="Reference" hint="Where it came from or went, e.g. “Owner transfer, TRC20 0x9f…”." error={f.fieldErrors.reference}>
            <TextInput id={`${id}-reference`} value={f.values.reference} onChange={(e) => f.setValue("reference", e.target.value)} {...errorProps(`${id}-reference`, f.fieldErrors.reference)} />
          </Field>
          <Field id={`${id}-reason`} label="Reason" hint="Goes in the audit log." error={f.fieldErrors.reason}>
            <TextArea id={`${id}-reason`} rows={2} value={f.values.reason} onChange={(e) => f.setValue("reason", e.target.value)} {...errorProps(`${id}-reason`, f.fieldErrors.reason)} />
          </Field>
        </>
      )}
    </Dialog>
  );
}
