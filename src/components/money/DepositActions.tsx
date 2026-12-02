"use client";

import { ReasonDialog } from "@/components/investors/ReasonDialog";
import { useDepositActions } from "@/hooks/money/useDeposits";
import { ASSETS, NETWORKS, networkName } from "@/lib/money/labels";
import { formatCents } from "@/lib/utils/format";
import { Button, CodeInput, Dialog, Field, Notice, Select, TextArea, TextInput, errorProps } from "@/components/ui";
import type { DepositAdmin } from "@/types/money";

/**
 * "Match a deposit" (A85) and, on a credited deposit, "Reverse" (A86). On the
 * Deposits list there is no deposit: the form starts empty. On an unmatched
 * deposit it starts with that deposit's hash, coin and network.
 */
export function DepositActions({ deposit, canReverse = false }: { deposit?: DepositAdmin; canReverse?: boolean }) {
  const unmatched = deposit?.adminStatus === "unmatched";
  const { notice, match, reverse } = useDepositActions({
    id: deposit?.id,
    match: unmatched && deposit.crypto ? { txHash: deposit.crypto.txHash ?? "", asset: deposit.crypto.asset, network: deposit.crypto.network } : undefined,
  });
  const showMatch = !deposit || unmatched;
  const showReverse = canReverse && deposit?.adminStatus === "credited" && deposit.investor;
  const m = match;

  return (
    <div className="flex flex-col gap-3">
      {(showMatch || showReverse) && (
        <div className="flex flex-wrap gap-2">
          {showMatch && (
            <Button tone={deposit ? "primary" : "secondary"} onClick={m.open} className="min-h-11">
              {deposit ? "Match to investor" : "Match a deposit"}
            </Button>
          )}
          {showReverse && (
            <Button tone="danger" onClick={reverse.open} className="min-h-11">
              Reverse deposit
            </Button>
          )}
        </div>
      )}
      {notice && <Notice tone="success">{notice}</Notice>}

      <Dialog
        open={m.isOpen}
        onClose={m.close}
        title="Match a deposit to an investor"
        error={m.error}
        onSubmit={m.submit}
        actions={
          <>
            <Button onClick={m.askingCode ? m.back : m.close}>{m.askingCode ? "Back" : "Cancel"}</Button>
            <Button type="submit" tone="primary" busy={m.pending} busyLabel={m.askingCode ? "Checking…" : "Matching…"}>
              {m.askingCode ? "Confirm and credit" : "Credit the investor"}
            </Button>
          </>
        }
      >
        {m.askingCode ? (
          <>
            <CodeInput id="match-code" label="Code from your authenticator app" value={m.code} onChange={m.setCode} invalid={Boolean(m.codeError)} describedBy={m.codeError ? "match-code-error" : undefined} />
            {m.codeError && (
              <p id="match-code-error" className="text-[13px] font-medium text-danger-700">
                {m.codeError}
              </p>
            )}
          </>
        ) : (
          <>
            <p className="text-sm">
              For coins the payment provider received but couldn&apos;t tie to an investor. We check the provider has the transaction, on the right coin and network, of at least $20, and not
              credited already. The investor is told as for any deposit.
            </p>
            <Field id="match-hash" label="Transaction hash" error={m.fieldErrors.txHash}>
              <TextInput id="match-hash" autoComplete="off" spellCheck={false} value={m.values.txHash} onChange={(e) => m.setValue("txHash", e.target.value)} className="font-mono text-sm" {...errorProps("match-hash", m.fieldErrors.txHash)} />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field id="match-asset" label="Coin" error={m.fieldErrors.asset}>
                <Select id="match-asset" value={m.values.asset} onChange={(e) => m.setValue("asset", e.target.value)} {...errorProps("match-asset", m.fieldErrors.asset)}>
                  <option value="">Choose…</option>
                  {ASSETS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field id="match-network" label="Network" error={m.fieldErrors.network}>
                <Select id="match-network" value={m.values.network} onChange={(e) => m.setValue("network", e.target.value)} {...errorProps("match-network", m.fieldErrors.network)}>
                  <option value="">Choose…</option>
                  {NETWORKS.map((n) => (
                    <option key={n} value={n}>
                      {networkName(n)}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field id="match-investor" label="Investor id" hint="On the investor's page, under their name." error={m.fieldErrors.investorId}>
              <TextInput id="match-investor" autoComplete="off" spellCheck={false} value={m.values.investorId} onChange={(e) => m.setValue("investorId", e.target.value)} {...errorProps("match-investor", m.fieldErrors.investorId)} />
            </Field>
            <Field id="match-reason" label="Reason" hint="Goes in the audit log." error={m.fieldErrors.reason}>
              <TextArea id="match-reason" rows={2} value={m.values.reason} onChange={(e) => m.setValue("reason", e.target.value)} {...errorProps("match-reason", m.fieldErrors.reason)} />
            </Field>
          </>
        )}
      </Dialog>

      {deposit && (
        <ReasonDialog id="reverse" form={reverse} title={`Reverse ${formatCents(deposit.amountCents)} from ${deposit.investor?.name ?? "this investor"}?`} confirm="Reverse deposit" busyLabel="Reversing…" tone="danger">
          <p className="text-sm">
            Takes {formatCents(deposit.amountCents)} back out of the investor&apos;s Available. If they have less than that available, it can&apos;t be reversed: put the account on hold and decide
            separately. The investor&apos;s history shows the deposit as reversed.
          </p>
        </ReasonDialog>
      )}
    </div>
  );
}
