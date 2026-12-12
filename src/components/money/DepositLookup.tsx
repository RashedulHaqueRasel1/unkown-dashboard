"use client";

import Link from "next/link";
import { useDepositLookup } from "@/hooks/money/useDeposits";
import { networkName } from "@/lib/money/labels";
import { formatRefCode } from "@/lib/money/form";
import { formatCents } from "@/lib/utils/format";
import { Button, Facts, Field, LocalTime, Panel, StatusBadge, TextInput, errorProps, type BadgeTone } from "@/components/ui";
import type { DepositLookup as Found } from "@/types/money";

const STATUS: Record<Found["status"], { label: string; tone: BadgeTone }> = {
  open: { label: "Waiting for the coins", tone: "caution" },
  paid: { label: "Credited", tone: "success" },
  expired: { label: "Time ran out", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "neutral" },
};

const mono = (text: string) => <span className="break-all font-mono text-[13px]">{text}</span>;

/** What one reference code found: who, how much, where, and the last TXID the investor submitted. */
function FoundDeposit({ d }: { d: Found }) {
  const status = STATUS[d.status];
  return (
    <div className="mt-5 space-y-5 border-t border-mist-200 pt-5">
      <div className="flex flex-wrap items-center gap-3">
        <p className="font-mono text-lg font-semibold">{d.refCode ? formatRefCode(d.refCode) : d.id}</p>
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
        {d.review && <StatusBadge tone={d.review.status === "matched" ? "success" : "caution"}>{d.review.status === "matched" ? "Matched by hand" : "Needs review"}</StatusBadge>}
      </div>
      <Facts
        items={[
          { label: "Investor", value: <Link href={`/investors/${encodeURIComponent(d.investor.id)}`} className="font-medium text-navy-800 underline">{d.investor.name}</Link> },
          { label: "Amount", value: `${formatCents(d.amountCents)} · ${d.asset} on ${networkName(d.network)}` },
          { label: "Our address", value: mono(d.address) },
          { label: "Started", value: <><LocalTime iso={d.createdAt} /> · ran out <LocalTime iso={d.expiresAt} /></> },
          {
            label: "Last TXID submitted",
            value: d.lastTxHash ? (
              <span className="flex flex-col gap-1">
                {mono(d.lastTxHash)}
                {d.explorerUrl && (
                  <a href={d.explorerUrl} target="_blank" rel="noreferrer" className="text-[13px] font-medium text-navy-800 underline">
                    Open on the blockchain
                  </a>
                )}
              </span>
            ) : (
              "None yet"
            ),
          },
          { label: "Checks", value: d.submitTries ? <>{d.submitTries} {d.submitTries === 1 ? "check" : "checks"}{d.checkedAt && <> · first <LocalTime iso={d.checkedAt} /></>}</> : "Not submitted" },
          ...(d.failNote ? [{ label: "Why it wasn't added", value: d.failNote }] : []),
          ...(d.paidAt ? [{ label: "Credited", value: <LocalTime iso={d.paidAt} /> }] : []),
        ]}
      />
      {d.review?.claimNote && <p className="rounded-xl bg-caution-50 px-4 py-3 text-sm text-caution-700">{d.review.claimNote}</p>}
      {d.others.length > 0 && (
        <div>
          <p className="label-caps text-ink-400">Same address, amount and time</p>
          <ul className="mt-2 space-y-2 text-sm">
            {d.others.map((o) => (
              <li key={o.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-mono">{o.refCode ? formatRefCode(o.refCode) : o.id}</span>
                <Link href={`/investors/${encodeURIComponent(o.investor.id)}`} className="text-navy-800 underline">{o.investor.name}</Link>
                <span className="text-ink-500">{o.status}</span>
                {o.lastTxHash && <span className="text-ink-500">TXID {mono(o.lastTxHash.slice(0, 12))}…</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {d.depositId && (
          <Link href={`/deposits/${encodeURIComponent(d.depositId)}`} className="inline-flex min-h-11 items-center rounded-xl border border-mist-200 px-4 text-sm font-semibold text-navy-800 hover:bg-mist-50">
            Open the deposit
          </Link>
        )}
        {d.review && !d.depositId && (
          <Link href={`/deposits/${encodeURIComponent(d.review.id)}`} className="inline-flex min-h-11 items-center rounded-xl bg-navy-900 px-4 text-sm font-semibold text-white hover:bg-navy-800">
            Check and match it
          </Link>
        )}
      </div>
    </div>
  );
}

/**
 * "Find by reference": the investor reads out the code on their deposit
 * screen ("482U 1j3A 62"); this shows their deposit and the last TXID they
 * submitted, so it can be checked on the chain and matched by hand.
 */
export function DepositLookup() {
  const { text, setText, found, error, pending, find, clear } = useDepositLookup();
  return (
    <Panel title="Find by reference" actions={found ? <Button onClick={clear} className="min-h-11">Clear</Button> : undefined}>
      <form onSubmit={(e) => void find(e)} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Field id="deposit-ref" label="Reference code" hint="From the investor's deposit screen, like 482U 1j3A 62. Capital and small letters matter." error={error ?? undefined} className="flex-1">
          <TextInput
            id="deposit-ref"
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            className="font-mono"
            {...errorProps("deposit-ref", error ?? undefined)}
          />
        </Field>
        <Button type="submit" tone="primary" busy={pending} busyLabel="Finding…" className="min-h-12 sm:mb-6">
          Find
        </Button>
      </form>
      {found && <FoundDeposit d={found} />}
    </Panel>
  );
}
