import type { Metadata } from "next";
import { RequestList } from "@/components/products/RequestList";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ListFooter, ListToolbar } from "@/components/tables/ListToolbar";
import { DataTable, EmptyState, ErrorState, Panel, StatusBadge, type Column } from "@/components/ui";
import { getAdminProducts, getAdminRequests } from "@/lib/api/product-data";
import { raisedPercent } from "@/lib/products/campaign";
import { CAMPAIGN_STATUSES, PRODUCT_SORTS, campaignStatus } from "@/lib/products/labels";
import { parseListQuery } from "@/lib/tables/query";
import { requestTime } from "@/lib/utils/clock";
import { formatCents, formatDate, formatNumber } from "@/lib/utils/format";
import type { ProductAdmin } from "@/types/products";

export const metadata: Metadata = { title: "Campaigns" };

const PATH = "/campaigns";

/**
 * Every campaign by status (flow F6), with the requests waiting for a
 * decision on top, oldest first (A46). The Inbox (step 8) gathers these too.
 */
export default function CampaignsPage({ searchParams }: PageProps<"/campaigns">) {
  return <SignedIn area="admin" permission="campaign.manage">{() => <Campaigns searchParams={searchParams} />}</SignedIn>;
}

async function Campaigns({ searchParams }: { searchParams: PageProps<"/campaigns">["searchParams"] }) {
  const query = parseListQuery(await searchParams, { statuses: CAMPAIGN_STATUSES.map((s) => s.value), sorts: PRODUCT_SORTS.map((s) => s.value) });
  const [res, pending, now] = await Promise.all([getAdminProducts(query, "campaignStatus"), getAdminRequests({ status: "pending" }), requestTime()]);
  const rows = res.ok ? res.data.data.filter((p) => p.campaign) : [];

  const columns: Column<ProductAdmin>[] = [
    { key: "name", header: "Product", cell: (p) => p.name },
    { key: "company", header: "Company", cell: (p) => p.company.name },
    {
      key: "status",
      header: "Status",
      cell: (p) => (p.campaign ? <StatusBadge tone={campaignStatus(p.campaign.status).tone}>{campaignStatus(p.campaign.status).label}</StatusBadge> : "—"),
    },
    { key: "raised", header: "Raised", cell: (p) => (p.campaign ? `${formatCents(p.campaign.poolCents)} · ${raisedPercent(p.campaign)}%` : "—"), numeric: true },
    { key: "investors", header: "Investors", cell: (p) => (p.campaign ? formatNumber(p.campaign.investorCount) : "—"), numeric: true, hideOnPhone: true },
    { key: "closes", header: "Closes", cell: (p) => (p.campaign ? formatDate(p.campaign.endsAt) : "—"), hideOnPhone: true },
  ];

  return (
    <ConsolePage>
      <PageHeader title="Campaigns" meta="Approved products and their campaigns." />
      <div className="mt-6 flex flex-col gap-6">
        <Panel title={pending.ok && pending.data.data.length ? `Requests waiting (${pending.data.total ?? pending.data.data.length})` : "Requests waiting"}>
          {pending.ok ? <RequestList requests={pending.data.data} mode="admin" showProduct now={now} /> : <ErrorState title="Requests didn't load" message={pending.error.message} />}
        </Panel>

        <div className="flex flex-col gap-4">
          <ListToolbar pathname={PATH} query={query} statuses={[{ value: null, label: "All" }, ...CAMPAIGN_STATUSES]} sorts={PRODUCT_SORTS} searchLabel="Search by product or company" />
          {res.ok ? (
            <>
              <DataTable
                caption="Campaigns"
                columns={columns}
                rows={rows}
                rowKey={(p) => p.id}
                href={(p) => `/products/${encodeURIComponent(p.id)}?tab=campaign&company=${encodeURIComponent(p.company.id)}`}
                empty={
                  <EmptyState icon="chart" title={query.q || query.status ? "No campaigns match" : "No campaigns yet"}>
                    {query.q || query.status ? "Try another status or search." : "A campaign starts when you approve a product."}
                  </EmptyState>
                }
              />
              {/* Products without a campaign are left out above, so the API's total would overcount. */}
              <ListFooter pathname={PATH} query={query} count={rows.length} total={rows.length === res.data.data.length ? res.data.total : null} nextCursor={res.data.nextCursor} />
            </>
          ) : (
            <ErrorState title="Campaigns didn't load" message={res.error.message} />
          )}
        </div>
      </div>
    </ConsolePage>
  );
}
