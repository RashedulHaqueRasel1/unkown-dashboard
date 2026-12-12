import type { Metadata } from "next";
import { InvestmentTable, NoInvestments } from "@/components/investments/InvestmentTable";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ListFooter, ListToolbar } from "@/components/tables/ListToolbar";
import { ErrorState, StatGrid, StatTile } from "@/components/ui";
import { getInvestments } from "@/lib/api/investment-data";
import { INVESTMENT_TABS } from "@/lib/investments/labels";
import { INVESTMENT_LIST_FILTERS, INVESTMENT_QUERY, scopeText } from "@/lib/investments/query";
import { countTotals } from "@/lib/tables/counts";
import { listHref, parseListQuery } from "@/lib/tables/query";

export const metadata: Metadata = { title: "Investments" };

const PATH = "/investments";

/** Every investment (flow F14, A97), by status, plan and date; investor and product pages link here filtered. */
export default function InvestmentsPage({ searchParams }: PageProps<"/investments">) {
  return <SignedIn area="admin" permission="investment.read">{() => <Investments searchParams={searchParams} />}</SignedIn>;
}

async function Investments({ searchParams }: { searchParams: PageProps<"/investments">["searchParams"] }) {
  const query = parseListQuery(await searchParams, INVESTMENT_QUERY);
  // Tile counts keep the screen's own filters (an investor's or a product's investments), not the tab.
  const scoped = { filters: query.filters };
  const [res, n] = await Promise.all([
    getInvestments(query),
    countTotals(getInvestments, { all: scoped, active: { ...scoped, status: "active" }, calculating: { ...scoped, status: "calculating" }, paidOut: { ...scoped, status: "paid_out" }, cancelled: { ...scoped, status: "cancelled" } }),
  ]);
  const tab = (status: string | null) => listHref(PATH, query, { status });
  const filtered = Boolean(query.q || query.status || Object.keys(query.filters ?? {}).length);
  const scope = scopeText(query.filters);

  return (
    <ConsolePage>
      <PageHeader title="Investments" meta={scope ?? "Payouts happen by themselves at the end. Stuck ones are on Payouts."} />
      <StatGrid className="mt-6">
        <StatTile label="All investments" value={n.all} hint="Every plan and status" icon="briefcase" tone="green" href={tab(null)} current={query.status === null} />
        <StatTile label="Running" value={n.active} hint="Counting down" icon="chart" href={tab("active")} current={query.status === "active"} />
        <StatTile label="Calculating" value={n.calculating} hint={n.calculating ? "Need sales data" : "None waiting"} icon="clock" tone={n.calculating ? "caution" : "navy"} href={tab("calculating")} current={query.status === "calculating"} />
        <StatTile label="Paid out" value={n.paidOut} hint={n.cancelled ? `${n.cancelled.toLocaleString("en")} cancelled` : "Back in wallets"} icon="check" href={tab("paid_out")} current={query.status === "paid_out"} />
      </StatGrid>
      <div className="mt-8">
        <ListToolbar
          pathname={PATH}
          query={query}
          statuses={INVESTMENT_TABS}
          sorts={[]}
          searchLabel="Investor, product or investment id"
          filters={INVESTMENT_LIST_FILTERS}
          counts={{ "": n.all, active: n.active, calculating: n.calculating, paid_out: n.paidOut, cancelled: n.cancelled }}
        />
      </div>
      <div className="mt-5 flex flex-col gap-4">
        {res.ok ? (
          <>
            <InvestmentTable
              rows={res.data.data}
              empty={
                <NoInvestments title={filtered ? "No investments match" : "No investments yet"}>
                  {filtered ? "Try another status, plan or date." : "Investments show here once investors put money in."}
                </NoInvestments>
              }
            />
            <ListFooter pathname={PATH} query={query} count={res.data.data.length} total={res.data.total} nextCursor={res.data.nextCursor} />
          </>
        ) : (
          <ErrorState title="Investments didn't load" message={res.error.message} />
        )}
      </div>
    </ConsolePage>
  );
}
