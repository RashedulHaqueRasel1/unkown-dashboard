import type { Metadata } from "next";
import { InvestmentTable, NoInvestments } from "@/components/investments/InvestmentTable";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ListFilters } from "@/components/tables/ListFilters";
import { ListFooter, ListToolbar } from "@/components/tables/ListToolbar";
import { ErrorState } from "@/components/ui";
import { getInvestments } from "@/lib/api/investment-data";
import { INVESTMENT_TABS } from "@/lib/investments/labels";
import { INVESTMENT_LIST_FILTERS, INVESTMENT_QUERY, scopeText } from "@/lib/investments/query";
import { parseListQuery } from "@/lib/tables/query";

export const metadata: Metadata = { title: "Investments" };

const PATH = "/investments";

/** Every investment (flow F14, A97), by status, plan and date; investor and product pages link here filtered. */
export default function InvestmentsPage({ searchParams }: PageProps<"/investments">) {
  return <SignedIn area="admin" permission="investment.read">{() => <Investments searchParams={searchParams} />}</SignedIn>;
}

async function Investments({ searchParams }: { searchParams: PageProps<"/investments">["searchParams"] }) {
  const query = parseListQuery(await searchParams, INVESTMENT_QUERY);
  const res = await getInvestments(query);
  const filtered = Boolean(query.q || query.status || Object.keys(query.filters ?? {}).length);
  const scope = scopeText(query.filters);

  return (
    <ConsolePage>
      <PageHeader title="Investments" meta={scope ?? "Payouts happen by themselves at the end. Stuck ones are on Payouts."} />
      <div className="mt-6 flex flex-col gap-4">
        <ListToolbar pathname={PATH} query={query} statuses={INVESTMENT_TABS} sorts={[]} searchLabel="Investor, product or investment id" />
        <ListFilters pathname={PATH} query={query} filters={INVESTMENT_LIST_FILTERS} />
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
