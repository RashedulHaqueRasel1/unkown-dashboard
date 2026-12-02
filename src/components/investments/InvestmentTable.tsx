import { DataTable, EmptyState, LocalTime, StatusBadge, type Column } from "@/components/ui";
import { investmentStatus, signedCents } from "@/lib/investments/labels";
import { planLabel } from "@/lib/products/labels";
import { formatCents } from "@/lib/utils/format";
import type { InvestmentAdmin } from "@/types/investments";
import type { ReactNode } from "react";

/**
 * Investments as a table (A97): on Investments, Payouts → Paid out and an
 * investor's Investments tab. Each row opens the investment.
 */
export function InvestmentTable({ rows, empty, showInvestor = true }: { rows: InvestmentAdmin[]; empty: ReactNode; showInvestor?: boolean }) {
  const columns: Column<InvestmentAdmin>[] = [
    ...(showInvestor
      ? [
          {
            key: "investor",
            header: "Investor",
            cell: (i: InvestmentAdmin) => (
              <span className="flex flex-col">
                <span className="font-medium text-ink-900">{i.investor.name}</span>
                <span className="text-[13px] text-ink-500">{i.product.name}</span>
              </span>
            ),
          },
        ]
      : [
          {
            key: "product",
            header: "Product",
            cell: (i: InvestmentAdmin) => (
              <span className="flex flex-col">
                <span className="font-medium text-ink-900">{i.product.name}</span>
                <span className="text-[13px] text-ink-500">{i.product.companyName}</span>
              </span>
            ),
          },
        ]),
    { key: "amount", header: "Amount", cell: (i) => formatCents(i.amountCents), numeric: true },
    { key: "plan", header: "Plan", cell: (i) => planLabel(i.plan), hideOnPhone: true },
    { key: "status", header: "Status", cell: (i) => <StatusBadge tone={i.stuck ? "danger" : investmentStatus(i.status).tone}>{i.stuck ? "Stuck" : investmentStatus(i.status).label}</StatusBadge> },
    { key: "result", header: "Result", cell: (i) => (i.result ? signedCents(i.result.profitCents) : "—"), numeric: true, hideOnPhone: true },
    { key: "started", header: "Started", cell: (i) => <LocalTime iso={i.createdAt} />, hideOnPhone: true },
    { key: "ends", header: "Ends", cell: (i) => <LocalTime iso={i.maturesAt} />, hideOnPhone: true },
  ];
  return <DataTable caption="Investments" columns={columns} rows={rows} rowKey={(i) => i.id} href={(i) => `/investments/${encodeURIComponent(i.id)}`} empty={empty} />;
}

/** The empty state for a list with nothing to show. */
export const NoInvestments = ({ title, children }: { title: string; children: ReactNode }) => (
  <EmptyState icon="briefcase" title={title}>
    {children}
  </EmptyState>
);
