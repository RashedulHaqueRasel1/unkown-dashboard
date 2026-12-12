import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn, type SignedInConsole } from "@/components/shell/SignedIn";
import { ListFooter, ListToolbar } from "@/components/tables/ListToolbar";
import { DataTable, EmptyState, ErrorState, RowLead, StatGrid, StatTile, StatusBadge, type Column } from "@/components/ui";
import { getAdminProducts, getCompanyProducts } from "@/lib/api/product-data";
import { seesCompany } from "@/lib/auth/require-staff";
import { can } from "@/lib/permissions";
import { CAMPAIGN_STATUSES, PRODUCT_SORTS, campaignStatus } from "@/lib/products/labels";
import { countTotals } from "@/lib/tables/counts";
import { listHref, parseListQuery } from "@/lib/tables/query";
import { formatDate } from "@/lib/utils/format";
import type { ProductAdmin } from "@/types/products";

export const metadata: Metadata = { title: "Sales data" };

const PATH = "/sales-data";

/**
 * Where sales data is entered and checked (flow F8): one row per product
 * open to investors, each opening its Sales data tab. A company sees its own
 * products; an admin sees every company's, by campaign status.
 */
export default function SalesDataPage({ searchParams }: PageProps<"/sales-data">) {
  return <SignedIn>{(c) => <SalesDataScreen console={c} searchParams={searchParams} />}</SignedIn>;
}

const statusCell = (p: ProductAdmin) => (p.campaign ? <StatusBadge tone={campaignStatus(p.campaign.status).tone}>{campaignStatus(p.campaign.status).label}</StatusBadge> : "—");

async function SalesDataScreen({ console: { user, actingAs }, searchParams }: { console: SignedInConsole; searchParams: PageProps<"/sales-data">["searchParams"] }) {
  if (seesCompany(user, actingAs)) {
    if (!can(user, "sales.write")) notFound();
    const res = await getCompanyProducts();
    const rows = res.ok ? res.data.filter((p) => p.campaign) : [];
    const columns: Column<ProductAdmin>[] = [
      { key: "name", header: "Product", cell: (p) => <RowLead title={p.name} subtitle={p.category ?? undefined} imageUrl={p.imageUrl} /> },
      { key: "status", header: "Campaign", cell: statusCell },
      { key: "closes", header: "Closes", cell: (p) => (p.campaign ? formatDate(p.campaign.endsAt) : "—"), hideOnPhone: true },
    ];
    return (
      <ConsolePage>
        <PageHeader title="Sales data" meta="Send each product's sales. Investors see them at once." />
        <div className="mt-6">
          {res.ok ? (
            <DataTable
              caption="Products with sales data"
              columns={columns}
              rows={rows}
              rowKey={(p) => p.id}
              href={(p) => `/products/${encodeURIComponent(p.id)}?tab=sales`}
              empty={
                <EmptyState icon="coins" title="No products open yet">
                  Sales data starts once an admin approves a product.
                </EmptyState>
              }
            />
          ) : (
            <ErrorState title="Your products didn't load" message={res.error.message} />
          )}
        </div>
      </ConsolePage>
    );
  }

  if (!can(user, "sales.release")) notFound();
  const query = parseListQuery(await searchParams, { statuses: CAMPAIGN_STATUSES.map((s) => s.value), sorts: PRODUCT_SORTS.map((s) => s.value) });
  const byCampaign = (q: typeof query) => getAdminProducts(q, "campaignStatus");
  const [res, n] = await Promise.all([
    byCampaign(query),
    countTotals(byCampaign, { live: { status: "live" }, fullyFunded: { status: "fully_funded" }, closed: { status: "closed" }, completed: { status: "completed" } }),
  ]);
  const tab = (status: string | null) => listHref(PATH, query, { status });
  const rows = res.ok ? res.data.data.filter((p) => p.campaign) : [];
  const columns: Column<ProductAdmin>[] = [
    { key: "name", header: "Product", cell: (p) => <RowLead title={p.name} subtitle={p.company.name} imageUrl={p.imageUrl} /> },
    { key: "status", header: "Campaign", cell: statusCell },
    { key: "closes", header: "Closes", cell: (p) => (p.campaign ? formatDate(p.campaign.endsAt) : "—"), hideOnPhone: true },
  ];

  return (
    <ConsolePage>
      <PageHeader title="Sales data" meta="Every product open to investors. Open one to check its data, release flagged rows or edit its unit value." />
      <StatGrid className="mt-6">
        <StatTile label="Live" value={n.live} hint="Need sales every period" icon="chart" tone="green" href={tab("live")} current={query.status === "live"} />
        <StatTile label="Fully funded" value={n.fullyFunded} hint="Still need sales data" icon="coins" href={tab("fully_funded")} current={query.status === "fully_funded"} />
        <StatTile label="Closed" value={n.closed} hint="Paying out the last plans" icon="lock" href={tab("closed")} current={query.status === "closed"} />
        <StatTile label="Completed" value={n.completed} hint="Every plan paid" icon="check" href={tab("completed")} current={query.status === "completed"} />
      </StatGrid>
      <div className="mt-8 flex flex-col gap-4">
        <ListToolbar pathname={PATH} query={query} statuses={[{ value: null, label: "All" }, ...CAMPAIGN_STATUSES]} sorts={PRODUCT_SORTS} searchLabel="Search by product or company" counts={{ live: n.live, fully_funded: n.fullyFunded, closed: n.closed, completed: n.completed }} />
        {res.ok ? (
          <>
            <DataTable
              caption="Products with sales data"
              columns={columns}
              rows={rows}
              rowKey={(p) => p.id}
              href={(p) => `/products/${encodeURIComponent(p.id)}?tab=sales&company=${encodeURIComponent(p.company.id)}`}
              empty={
                <EmptyState icon="coins" title={query.q || query.status ? "No products match" : "No products open yet"}>
                  {query.q || query.status ? "Try another status or search." : "Sales data starts once you approve a product."}
                </EmptyState>
              }
            />
            {/* Products without a campaign are left out above, so the API's total would overcount. */}
            <ListFooter pathname={PATH} query={query} count={rows.length} total={rows.length === res.data.data.length ? res.data.total : null} nextCursor={res.data.nextCursor} />
          </>
        ) : (
          <ErrorState title="Products didn't load" message={res.error.message} />
        )}
      </div>
    </ConsolePage>
  );
}
