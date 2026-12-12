import { DataTable, EmptyState, Facts, LocalTime, Panel, type Column } from "@/components/ui";
import { formatCents } from "@/lib/utils/format";
import type { CompanyFunding, RoundFunding } from "@/types/treasury";
import type { ReactNode } from "react";
import { LedgerTable } from "./LedgerTable";

/** "Admin owes you $X", "You owe the admin $X" or "Settled", from a balance in cents. */
export function balanceLine(cents: number, forCompany: boolean) {
  if (cents > 0) return forCompany ? `The admin owes you ${formatCents(cents)}` : `Admin owes the company ${formatCents(cents)}`;
  if (cents < 0) return forCompany ? `You owe the admin ${formatCents(-cents)}` : `Company owes the admin ${formatCents(-cents)}`;
  return "Settled";
}

export function BalanceCell({ cents, forCompany = false }: { cents: number; forCompany?: boolean }) {
  return <span className={cents < 0 ? "font-semibold text-danger-700" : cents > 0 ? "font-semibold text-green-700" : undefined}>{balanceLine(cents, forCompany)}</span>;
}

export function roundColumns(forCompany: boolean): Column<RoundFunding>[] {
  return [
    { key: "name", header: "Round", cell: (r) => <span className="font-medium text-ink-900">{`${r.name}, round ${r.round}`}</span> },
    { key: "plan", header: "Plan", cell: (r) => (r.plan === "low_risk" ? "Low risk" : "High risk"), hideOnPhone: true },
    { key: "raised", header: "From investors", cell: (r) => formatCents(r.raisedCents), numeric: true },
    { key: "paid", header: forCompany ? "Admin paid you" : "Admin paid (Pay)", cell: (r) => formatCents(r.releasedCents), numeric: true },
    { key: "received", header: forCompany ? "You gave the admin" : "Company gave (Add dollars)", cell: (r) => formatCents(r.repaidCents), numeric: true },
    { key: "debt", header: "Reserve covered (debt)", cell: (r) => <span className={r.debtCents > 0 ? "font-semibold text-danger-700" : undefined}>{formatCents(r.debtCents)}</span>, numeric: true },
    { key: "balance", header: "Balance", cell: (r) => <BalanceCell cents={r.balanceCents} forCompany={forCompany} /> },
    { key: "payout", header: "Payout day", cell: (r) => (r.payoutAt ? <LocalTime iso={r.payoutAt} /> : "Per slot"), hideOnPhone: true },
  ];
}

/**
 * A company's account with the admin (A120, A124; 09, "Round money"). All
 * money sits in the admin wallet; the company keeps no wallet, only this
 * account: what the admin owes it, or what it owes the admin. They settle in
 * cash with Pay and Add dollars. The admin's company page and the company's
 * own Funding page show the same; `actions` (Pay, Add dollars) sit above it.
 */
export function FundingSummary({ funding: f, forCompany = false, actions }: { funding: CompanyFunding; forCompany?: boolean; actions?: ReactNode }) {
  const total = (pick: (r: RoundFunding) => number) => f.rounds.reduce((n, r) => n + pick(r), 0);
  return (
    <div className="flex flex-col gap-6">
      {actions}
      {f.roundDebtCents > 0 && (
        <p role="status" className="rounded-2xl border border-caution-700/30 bg-caution-50 px-4 py-3 text-sm font-medium text-ink-900">
          {forCompany ? "You owe" : "This company owes"} {formatCents(f.roundDebtCents)} that the reserve fund paid investors. It doesn&apos;t stop new rounds, but{" "}
          {forCompany ? "please pay it to the admin." : "it stays on the account until paid with Add dollars."}
        </p>
      )}
      <Panel title={forCompany ? "Your account with the admin" : "Account with the admin"}>
        <p className="text-2xl font-semibold tabular">
          <BalanceCell cents={f.balanceCents} forCompany={forCompany} />
        </p>
        <div className="mt-4">
          <Facts
            items={[
              { label: "Raised from investors", value: <span className="tabular">{formatCents(total((r) => r.raisedCents))}</span> },
              { label: forCompany ? "Admin paid you (cash)" : "Admin paid the company (Pay)", value: <span className="tabular">{formatCents(total((r) => r.releasedCents))}</span> },
              { label: forCompany ? "You gave the admin (cash)" : "Company gave the admin (Add dollars)", value: <span className="tabular">{formatCents(total((r) => r.repaidCents))}</span> },
              { label: "Reserve fund covered (debt)", value: <span className={f.roundDebtCents > 0 ? "font-semibold text-danger-700 tabular" : "tabular"}>{formatCents(f.roundDebtCents)}</span> },
            ]}
          />
        </div>
        <p className="mt-4 text-xs text-ink-500">
          {forCompany
            ? "All money stays in the admin wallet: investors are paid from there, and slot profits and losses are booked to your account. You settle with the admin in cash; only the admin records it."
            : "All money stays in the admin wallet. Low risk: the company owes back what it was paid plus the return. High risk: slot profits are owed by the company, slot losses are owed to it."}
        </p>
      </Panel>
      <Panel title="By round">
        <DataTable
          caption="Account by round"
          columns={roundColumns(forCompany)}
          rows={f.rounds}
          rowKey={(r) => `${r.productId}-${r.round}`}
          empty={<EmptyState icon="layers" title="No rounds yet">Rounds show here once a product is approved.</EmptyState>}
        />
      </Panel>
      <Panel title={forCompany ? "Cash payments" : "Recorded cash payments"}>
        <LedgerTable entries={f.entries} empty={<EmptyState icon="bank" title="No payments yet">Pay and Add dollars show here once recorded.</EmptyState>} />
      </Panel>
    </div>
  );
}
