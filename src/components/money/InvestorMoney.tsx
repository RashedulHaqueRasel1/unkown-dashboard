import { DataTable, EmptyState, ErrorState, LocalTime, Panel, StatusBadge, type Column } from "@/components/ui";
import { depositStatus, reviewStatus } from "@/lib/money/labels";
import { formatCents } from "@/lib/utils/format";
import type { DepositAdmin, WithdrawalAdmin } from "@/types/money";
import type { ActionResult, Page } from "@/types/shared";

/**
 * One investor's deposits and withdrawals on their Wallet tab (A83, A87
 * filtered by investor). `null` means the admin can't see that list.
 */
export function InvestorMoney({ deposits, withdrawals }: { deposits: ActionResult<Page<DepositAdmin>> | null; withdrawals: ActionResult<Page<WithdrawalAdmin>> | null }) {
  const depositColumns: Column<DepositAdmin>[] = [
    { key: "ref", header: "Deposit", cell: (d) => <span className="tabular">{d.reference}</span> },
    { key: "amount", header: "Amount", cell: (d) => formatCents(d.amountCents), numeric: true },
    { key: "coin", header: "Coin", cell: (d) => (d.crypto ? `${d.crypto.asset} · ${d.crypto.network}` : "—"), hideOnPhone: true },
    { key: "status", header: "Status", cell: (d) => <StatusBadge tone={depositStatus(d.adminStatus).tone}>{depositStatus(d.adminStatus).label}</StatusBadge> },
    { key: "when", header: "Seen", cell: (d) => <LocalTime iso={d.createdAt} />, hideOnPhone: true },
  ];
  const withdrawalColumns: Column<WithdrawalAdmin>[] = [
    { key: "ref", header: "Withdrawal", cell: (w) => <span className="tabular">{w.reference}</span> },
    { key: "amount", header: "Amount", cell: (w) => formatCents(w.quote.amountCents), numeric: true },
    { key: "coin", header: "Coin", cell: (w) => `${w.address.asset} · ${w.address.network}`, hideOnPhone: true },
    { key: "status", header: "Status", cell: (w) => <StatusBadge tone={reviewStatus(w.reviewStatus).tone}>{reviewStatus(w.reviewStatus).label}</StatusBadge> },
    { key: "when", header: "Asked", cell: (w) => <LocalTime iso={w.createdAt} />, hideOnPhone: true },
  ];

  return (
    <>
      {deposits && (
        <Panel title="Deposits">
          {deposits.ok ? (
            <DataTable
              caption="Deposits"
              columns={depositColumns}
              rows={deposits.data.data}
              rowKey={(d) => d.id}
              href={(d) => `/deposits/${encodeURIComponent(d.id)}`}
              empty={<EmptyState icon="arrowDown" title="No deposits yet">Deposits show here once coins arrive.</EmptyState>}
            />
          ) : (
            <ErrorState title="Deposits didn't load" message={deposits.error.message} />
          )}
        </Panel>
      )}
      {withdrawals && (
        <Panel title="Withdrawals">
          {withdrawals.ok ? (
            <DataTable
              caption="Withdrawals"
              columns={withdrawalColumns}
              rows={withdrawals.data.data}
              rowKey={(w) => w.id}
              href={(w) => `/withdrawals/${encodeURIComponent(w.id)}`}
              empty={<EmptyState icon="wallet" title="No withdrawals yet">Withdrawals show here once the investor asks for one.</EmptyState>}
            />
          ) : (
            <ErrorState title="Withdrawals didn't load" message={withdrawals.error.message} />
          )}
        </Panel>
      )}
    </>
  );
}
