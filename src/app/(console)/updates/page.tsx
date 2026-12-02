import type { Metadata } from "next";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { DataTable, EmptyState, ErrorState, StatusBadge, type Column } from "@/components/ui";
import { getCompanyProducts } from "@/lib/api/product-data";
import { campaignStatus } from "@/lib/products/labels";
import type { ProductAdmin } from "@/types/products";

export const metadata: Metadata = { title: "Updates" };

/** Where a company writes updates (flow F9): pick the product, then its Updates tab. */
export default function UpdatesPage() {
  return <SignedIn area="company" permission="content.write">{() => <Updates />}</SignedIn>;
}

async function Updates() {
  const res = await getCompanyProducts();
  const rows = res.ok ? res.data.filter((p) => p.campaign) : [];
  const columns: Column<ProductAdmin>[] = [
    { key: "name", header: "Product", cell: (p) => p.name },
    { key: "status", header: "Campaign", cell: (p) => (p.campaign ? <StatusBadge tone={campaignStatus(p.campaign.status).tone}>{campaignStatus(p.campaign.status).label}</StatusBadge> : "—") },
  ];
  return (
    <ConsolePage>
      <PageHeader title="Updates" meta="Tell investors what is happening. Updates are published at once, and investors and watchers are told." />
      <div className="mt-6">
        {res.ok ? (
          <DataTable
            caption="Products to write updates for"
            columns={columns}
            rows={rows}
            rowKey={(p) => p.id}
            href={(p) => `/products/${encodeURIComponent(p.id)}?tab=updates`}
            empty={
              <EmptyState icon="document" title="No products open yet">
                You can post updates once an admin approves a product.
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
