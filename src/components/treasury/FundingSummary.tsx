import { DataTable, EmptyState, Facts, LocalTime, Panel, type Column } from "@/components/ui";
import { formatCents } from "@/lib/utils/format";
import type { CompanyFunding, ProductFunding } from "@/types/treasury";
import type { ReactNode } from "react";
import { LedgerTable } from "./LedgerTable";

/**
 * A company's funding (A120, A124): what it was sent from the reserve fund,
 * the investors' profit share it owes, what it paid and what is left. The
 * admin's company page and the company's own Funding page show the same;
 * `actions` (recording payments) sit above it.
 */
export function FundingSummary({ funding: f, forCompany = false, actions }: { funding: CompanyFunding; forCompany?: boolean; actions?: ReactNode }) {
  const columns: Column<ProductFunding>[] = [
    { key: "name", header: "Product", cell: (p) => <span className="font-medium text-ink-900">{p.name}</span> },
    { key: "sent", header: forCompany ? "Sent to you" : "Sent", cell: (p) => formatCents(p.sentCents), numeric: true },
    { key: "due", header: "Profit share due", cell: (p) => formatCents(p.profitShareDueCents), numeric: true },
    { key: "received", header: forCompany ? "Paid" : "Received", cell: (p) => formatCents(p.receivedCents), numeric: true },
    { key: "outstanding", header: "Still to pay", cell: (p) => <span className={p.outstandingCents > 0 ? "font-semibold text-danger-700" : undefined}>{formatCents(p.outstandingCents)}</span>, numeric: true },
    { key: "through", header: "Due through", cell: (p) => (p.dueThrough ? <LocalTime iso={p.dueThrough} /> : "—"), hideOnPhone: true },
  ];

  return (
    <div className="flex flex-col gap-6">
      {actions}
      <Panel title="Funding">
        <Facts
          items={[
            { label: forCompany ? "Sent to you" : "Sent from the reserve fund", value: <span className="tabular">{formatCents(f.sentCents)}</span> },
            { label: "Investors' profit share due", value: <span className="tabular">{formatCents(f.profitShareDueCents)}</span> },
            { label: forCompany ? "You've paid" : "Received", value: <span className="tabular">{formatCents(f.receivedCents)}</span> },
            {
              label: "Still to pay",
              value: <span className={f.outstandingCents > 0 ? "font-semibold text-danger-700 tabular" : "tabular"}>{formatCents(f.outstandingCents)}</span>,
            },
          ]}
        />
        <p className="mt-4 text-xs text-ink-500">
          {forCompany
            ? "The profit share for a period is due once it has ended a set number of days ago. Only Vestora records payments; tell us when you've paid."
            : "Profit share is due once a period ended more than the set number of days ago (Settings → Rules). Investors are paid on time either way, from the reserve fund."}
        </p>
      </Panel>
      <Panel title="By product">
        <DataTable caption="Funding by product" columns={columns} rows={f.byProduct} rowKey={(p) => p.productId} empty={<EmptyState icon="layers" title="Nothing yet">Products show here once money is sent or a profit share is due.</EmptyState>} />
      </Panel>
      <Panel title={forCompany ? "Payments" : "Recorded payments"}>
        <LedgerTable entries={f.entries} empty={<EmptyState icon="bank" title="No payments yet">Money sent and received shows here once it&apos;s recorded.</EmptyState>} />
      </Panel>
    </div>
  );
}
