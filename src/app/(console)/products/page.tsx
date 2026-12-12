import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ListFooter, ListToolbar } from "@/components/tables/ListToolbar";
import { ButtonLink, DataTable, EmptyState, ErrorState, ProgressBar, RowLead, StatGrid, StatTile, StatusBadge, type Column } from "@/components/ui";
import { getAdminProducts, getCompanyProducts } from "@/lib/api/product-data";
import { seesCompany } from "@/lib/auth/require-staff";
import { can } from "@/lib/permissions";
import { raisedPercent } from "@/lib/products/campaign";
import { PRODUCT_SORTS, REVIEW_STATUSES, productStatus, reviewStatus } from "@/lib/products/labels";
import { countTotals } from "@/lib/tables/counts";
import { listHref, parseListQuery } from "@/lib/tables/query";
import { formatCents, formatDate } from "@/lib/utils/format";
import type { ProductAdmin } from "@/types/products";

export const metadata: Metadata = { title: "Products" };

const PATH = "/products";

/**
 * Products (flow F5). The company (and an admin acting as it) sees its own,
 * with "New product"; an admin sees every company's, to review.
 */
export default function ProductsPage({ searchParams }: PageProps<"/products">) {
  return (
    <SignedIn>
      {({ user, actingAs }) => {
        if (seesCompany(user, actingAs)) return <CompanyProducts canCreate={can(user, "product.create")} />;
        if (!can(user, "product.review")) notFound();
        return <AdminProducts searchParams={searchParams} />;
      }}
    </SignedIn>
  );
}

/** Raised so far with a bar toward the target, or the proposed target before approval. */
function raised(p: ProductAdmin) {
  if (!p.campaign) return p.proposedCampaign.targetCapCents === null ? "—" : <span className="text-ink-500">{`Target ${formatCents(p.proposedCampaign.targetCapCents)}`}</span>;
  const percent = raisedPercent(p.campaign);
  return (
    <span className="ml-auto flex w-36 flex-col items-end gap-1.5">
      <span className="font-semibold text-ink-900">{`${formatCents(p.campaign.poolCents)} · ${percent}%`}</span>
      <ProgressBar percent={percent} label={`${p.name}: ${percent}% raised`} />
    </span>
  );
}

const productLead = (p: ProductAdmin, withCompany: boolean) => (
  <RowLead title={p.name} subtitle={[withCompany ? p.company.name : null, p.category].filter(Boolean).join(" · ") || undefined} imageUrl={p.imageUrl} />
);

const statusCell = (p: ProductAdmin) => {
  const s = productStatus(p);
  return <StatusBadge tone={s.tone}>{s.label}</StatusBadge>;
};

async function CompanyProducts({ canCreate }: { canCreate: boolean }) {
  const res = await getCompanyProducts();
  const columns: Column<ProductAdmin>[] = [
    { key: "name", header: "Product", cell: (p) => productLead(p, false) },
    { key: "status", header: "Status", cell: statusCell },
    { key: "raised", header: "Raised", cell: raised, numeric: true },
    { key: "closes", header: "Closes", cell: (p) => (p.campaign ? formatDate(p.campaign.endsAt) : "—"), hideOnPhone: true },
  ];

  return (
    <ConsolePage>
      <PageHeader
        title="Products"
        meta="What investors can put money into. A product goes live once an admin approves it."
        actions={canCreate ? <ButtonLink href="/products/new" tone="primary">New product</ButtonLink> : undefined}
      />
      <div className="mt-6">
        {res.ok ? (
          <DataTable
            caption="Your products"
            columns={columns}
            rows={res.data}
            rowKey={(p) => p.id}
            href={(p) => `${PATH}/${encodeURIComponent(p.id)}`}
            empty={
              <EmptyState icon="layers" title="No products yet">
                {canCreate ? "Create your first product, then send it for review." : "Products your company creates show here."}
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

async function AdminProducts({ searchParams }: { searchParams: PageProps<"/products">["searchParams"] }) {
  const query = parseListQuery(await searchParams, { statuses: REVIEW_STATUSES.map((s) => s.value), sorts: PRODUCT_SORTS.map((s) => s.value) });
  const byReview = (q: typeof query) => getAdminProducts(q, "reviewStatus");
  const [res, n] = await Promise.all([
    byReview(query),
    countTotals(byReview, { all: {}, draft: { status: "draft" }, inReview: { status: "in_review" }, changes: { status: "changes_requested" }, approved: { status: "approved" } }),
  ]);
  const tab = (status: string | null) => listHref(PATH, query, { status });
  const columns: Column<ProductAdmin>[] = [
    { key: "name", header: "Product", cell: (p) => productLead(p, true) },
    { key: "review", header: "Review", cell: (p) => <StatusBadge tone={reviewStatus(p.reviewStatus).tone}>{reviewStatus(p.reviewStatus).label}</StatusBadge> },
    { key: "campaign", header: "Campaign", cell: (p) => (p.campaign ? statusCell(p) : "—"), hideOnPhone: true },
    { key: "raised", header: "Raised", cell: raised, numeric: true, hideOnPhone: true },
    { key: "closes", header: "Closes", cell: (p) => (p.campaign ? formatDate(p.campaign.endsAt) : "—"), hideOnPhone: true },
  ];

  return (
    <ConsolePage>
      <PageHeader title="Products" meta="Every company's products, and those waiting for your review." />
      <StatGrid className="mt-6">
        <StatTile label="All products" value={n.all} hint={n.draft ? `${n.draft.toLocaleString("en")} still drafts` : "Every company's"} icon="layers" tone="green" href={tab(null)} current={query.status === null} />
        <StatTile label="In review" value={n.inReview} hint={n.inReview ? "Waiting for your decision" : "Nothing to review"} icon="eye" tone={n.inReview ? "caution" : "navy"} href={tab("in_review")} current={query.status === "in_review"} />
        <StatTile label="Changes asked" value={n.changes} hint="Back with the company" icon="refresh" href={tab("changes_requested")} current={query.status === "changes_requested"} />
        <StatTile label="Approved" value={n.approved} hint="Open to investors" icon="check" href={tab("approved")} current={query.status === "approved"} />
      </StatGrid>
      <div className="mt-8">
        <ListToolbar
          counts={{ "": n.all, draft: n.draft, in_review: n.inReview, changes_requested: n.changes, approved: n.approved }}
          pathname={PATH}
          query={query}
          statuses={[{ value: null, label: "All" }, ...REVIEW_STATUSES]}
          sorts={PRODUCT_SORTS}
          searchLabel="Search by product or company"
        />
      </div>
      <div className="mt-5 flex flex-col gap-4">
        {res.ok ? (
          <>
            <DataTable
              caption="Products"
              columns={columns}
              rows={res.data.data}
              rowKey={(p) => p.id}
              // An admin reads one product as its company (rule S8), so the link carries the company.
              href={(p) => `${PATH}/${encodeURIComponent(p.id)}?company=${encodeURIComponent(p.company.id)}`}
              empty={
                <EmptyState icon="layers" title={query.q || query.status ? "No products match" : "No products yet"}>
                  {query.q || query.status ? "Try another status or search." : "Products companies create show here."}
                </EmptyState>
              }
            />
            <ListFooter pathname={PATH} query={query} count={res.data.data.length} total={res.data.total} nextCursor={res.data.nextCursor} />
          </>
        ) : (
          <ErrorState title="Products didn't load" message={res.error.message} />
        )}
      </div>
    </ConsolePage>
  );
}
