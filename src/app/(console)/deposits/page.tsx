import type { Metadata } from "next";
import { DepositActions } from "@/components/money/DepositActions";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ListFilters } from "@/components/tables/ListFilters";
import { ListFooter, ListToolbar } from "@/components/tables/ListToolbar";
import { DataTable, EmptyState, ErrorState, LocalTime, StatusBadge, type Column } from "@/components/ui";
import { getDeposits } from "@/lib/api/money-data";
import { DEPOSIT_TABS, depositStatus, shorten } from "@/lib/money/labels";
import { DEPOSIT_QUERY, MONEY_LIST_FILTERS } from "@/lib/money/query";
import { parseListQuery } from "@/lib/tables/query";
import { formatCents } from "@/lib/utils/format";
import type { DepositAdmin } from "@/types/money";

export const metadata: Metadata = { title: "Deposits" };

const PATH = "/deposits";

/**
 * Every deposit (flow F12, A83). Deposits happen by themselves; admins watch
 * for stuck ones and fix the few that need a person.
 */
export default function DepositsPage({ searchParams }: PageProps<"/deposits">) {
  return <SignedIn area="admin" permission="deposit.manage">{() => <Deposits searchParams={searchParams} />}</SignedIn>;
}

async function Deposits({ searchParams }: { searchParams: PageProps<"/deposits">["searchParams"] }) {
  const query = parseListQuery(await searchParams, DEPOSIT_QUERY);
  const res = await getDeposits(query);
  const filtered = Boolean(query.q || query.status || Object.keys(query.filters ?? {}).length);

  const columns: Column<DepositAdmin>[] = [
    {
      key: "investor",
      header: "Investor",
      cell: (d) => (
        <span className="flex flex-col">
          <span className="font-medium text-ink-900">{d.investor?.name ?? "No investor found"}</span>
          <span className="text-[13px] text-ink-500 tabular">{d.reference}</span>
        </span>
      ),
    },
    { key: "amount", header: "Amount", cell: (d) => formatCents(d.amountCents), numeric: true },
    { key: "coin", header: "Coin", cell: (d) => (d.crypto ? `${d.crypto.asset} · ${d.crypto.network}` : "—") },
    { key: "status", header: "Status", cell: (d) => <StatusBadge tone={depositStatus(d.adminStatus).tone}>{depositStatus(d.adminStatus).label}</StatusBadge> },
    { key: "hash", header: "Transaction hash", cell: (d) => (d.crypto?.txHash ? <span className="font-mono text-[13px]">{shorten(d.crypto.txHash)}</span> : "—"), hideOnPhone: true },
    { key: "when", header: "Seen", cell: (d) => <LocalTime iso={d.createdAt} />, hideOnPhone: true },
  ];

  return (
    <ConsolePage>
      <PageHeader
        title="Deposits"
        meta="Deposits are credited by themselves. Under $20, or on the wrong coin or network, is never credited and never returned."
        actions={<DepositActions />}
      />
      <div className="mt-6 flex flex-col gap-4">
        <ListToolbar pathname={PATH} query={query} statuses={DEPOSIT_TABS} sorts={[]} searchLabel="Investor, reference, address or hash" />
        <ListFilters pathname={PATH} query={query} filters={MONEY_LIST_FILTERS} />
      </div>
      <div className="mt-5 flex flex-col gap-4">
        {res.ok ? (
          <>
            <DataTable
              caption="Deposits"
              columns={columns}
              rows={res.data.data}
              rowKey={(d) => d.id}
              href={(d) => `${PATH}/${encodeURIComponent(d.id)}`}
              empty={
                <EmptyState icon="arrowDown" title={filtered ? "No deposits match" : "No deposits yet"}>
                  {query.status === "stuck" ? "Nothing has been confirming for over an hour." : filtered ? "Try another status, coin or date." : "Deposits show here as the payment provider sees them."}
                </EmptyState>
              }
            />
            <ListFooter pathname={PATH} query={query} count={res.data.data.length} total={res.data.total} nextCursor={res.data.nextCursor} />
          </>
        ) : (
          <ErrorState title="Deposits didn't load" message={res.error.message} />
        )}
      </div>
    </ConsolePage>
  );
}
