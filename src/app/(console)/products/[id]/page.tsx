import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CampaignActions } from "@/components/products/CampaignActions";
import { ProductForm } from "@/components/products/ProductForm";
import { ProductReview } from "@/components/products/ProductReview";
import { RequestList } from "@/components/products/RequestList";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn, type SignedInConsole } from "@/components/shell/SignedIn";
import { EmptyState, ErrorState, Facts, LocalTime, Notice, Panel, StatusBadge } from "@/components/ui";
import { getAdminRequests, getCompanyRequests, getProduct } from "@/lib/api/product-data";
import { seesCompany } from "@/lib/auth/require-staff";
import { can } from "@/lib/permissions";
import { campaignActions, raisedPercent, relativeTo } from "@/lib/products/campaign";
import { isEditableDraft } from "@/lib/products/form";
import { campaignStatus, reviewStatus } from "@/lib/products/labels";
import { requestTime } from "@/lib/utils/clock";
import { cn } from "@/lib/utils/cn";
import { formatCents, formatNumber } from "@/lib/utils/format";
import type { ProductAdmin } from "@/types/products";

export const metadata: Metadata = { title: "Product" };

const TABS = [
  { key: "details", label: "Details" },
  { key: "campaign", label: "Campaign" },
] as const;
type Tab = (typeof TABS)[number]["key"];

/**
 * One product, the same page for the company and the admin (plan, "Product
 * page"): Details (flow F5) and Campaign with its requests (flow F6). An
 * admin who isn't acting as the company opens it from the Products list,
 * whose link carries `?company=`, and reads it as that company (rule S8).
 */
export default function ProductPage({ params, searchParams }: PageProps<"/products/[id]">) {
  return <SignedIn>{(c) => <Product console={c} params={params} searchParams={searchParams} />}</SignedIn>;
}

async function Product({
  console: { user, actingAs },
  params,
  searchParams,
}: {
  console: SignedInConsole;
  params: PageProps<"/products/[id]">["params"];
  searchParams: PageProps<"/products/[id]">["searchParams"];
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const tab: Tab = query.tab === "campaign" ? "campaign" : "details";
  const asCompany = seesCompany(user, actingAs);
  // An admin outside the company reviews; they need the permission and the company from the link.
  if (!asCompany && !can(user, "product.review")) notFound();
  const companyId = asCompany ? undefined : typeof query.company === "string" ? query.company : undefined;
  const back = { href: "/products", label: "Products" };

  if (!asCompany && !companyId) {
    return (
      <ConsolePage>
        <PageHeader title="Product" back={back} />
        <ErrorState title="Open this product from the Products list" message="The link is missing the company, so the product can't be read." />
      </ConsolePage>
    );
  }

  const res = await getProduct(id, companyId);
  if (!res.ok && res.status === 404) notFound();
  if (!res.ok) {
    return (
      <ConsolePage>
        <PageHeader title="Product" back={back} />
        <ErrorState title="This product didn't load" message={res.error.message} />
      </ConsolePage>
    );
  }

  const p = res.data;
  const now = await requestTime();
  const direct = user.kind === "admin";
  const suspended = user.kind === "company_user" && user.company?.status === "suspended";
  const allowed = campaignActions(p, user, { companySuspended: suspended, now });
  const review = reviewStatus(p.reviewStatus);
  const tabHref = (t: Tab) => {
    const search = new URLSearchParams();
    if (t !== "details") search.set("tab", t);
    if (companyId) search.set("company", companyId);
    const s = search.toString();
    return `/products/${encodeURIComponent(p.id)}${s ? `?${s}` : ""}`;
  };

  return (
    <ConsolePage>
      <PageHeader
        title={p.name}
        back={back}
        meta={
          <>
            <span>{p.company.name}</span>
            <StatusBadge tone={review.tone}>{review.label}</StatusBadge>
            {p.campaign && <StatusBadge tone={campaignStatus(p.campaign.status).tone}>{campaignStatus(p.campaign.status).label}</StatusBadge>}
          </>
        }
      />

      <nav aria-label="Product sections" className="mt-6 flex gap-1 border-b border-ink-900/10">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={tabHref(t.key)}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex min-h-11 items-center border-b-2 px-4 text-sm font-medium",
              tab === t.key ? "border-pine-900 text-ink-900" : "border-transparent text-ink-500 hover:text-ink-900",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      <div className="mt-6 flex flex-col gap-6">
        {suspended && <Notice tone="caution">Your company is suspended. You can view, not change.</Notice>}
        {tab === "details" ? (
          <>
            {!asCompany && (p.reviewStatus === "in_review" || p.reviewStatus === "draft") && <ProductReview productId={p.id} productName={p.name} inReview={p.reviewStatus === "in_review"} />}
            {!asCompany && <Notice tone="info">To change this product yourself, act as {p.company.name} from its company page.</Notice>}
            <ProductForm
              product={p}
              editable={asCompany && !suspended && p.reviewStatus !== "in_review" && can(user, "product.edit_draft")}
              canSubmit={asCompany && can(user, "product.submit") && isEditableDraft(p)}
              canRequest={asCompany && can(user, "campaign.request")}
              direct={direct}
            />
          </>
        ) : (
          <CampaignTab product={p} allowed={allowed} companyId={companyId} now={now} outside={!asCompany} admin={direct} />
        )}
      </div>
    </ConsolePage>
  );
}

async function CampaignTab({
  product: p,
  allowed,
  companyId,
  now,
  outside,
  admin,
}: {
  product: ProductAdmin;
  allowed: ReturnType<typeof campaignActions>;
  companyId?: string;
  now: number;
  /** An admin who isn't acting as the company: reads requests with the admin list (A46). */
  outside: boolean;
  /** Any admin decides requests (A47, A48); a company cancels its own. */
  admin: boolean;
}) {
  const c = p.campaign;
  if (!c) {
    return (
      <EmptyState icon="chart" title="No campaign yet">
        The campaign starts once an admin approves the product. Its target and dates are on the Details tab.
      </EmptyState>
    );
  }

  const requests = outside ? await productRequests(p.company.id) : await getCompanyRequests();
  const mine = requests.ok ? requests.data.filter((r) => r.product.id === p.id) : [];
  const status = campaignStatus(c.status);

  return (
    <>
      <Panel title="Campaign">
        <Facts
          items={[
            {
              label: "Status",
              value: (
                <span className="flex flex-col gap-1">
                  <span>
                    <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                    {c.status === "paused" && c.pausedBy && c.pausedAt && (
                      <span className="ml-2 text-ink-500">
                        by {c.pausedBy.name}, {relativeTo(c.pausedAt, now)}
                      </span>
                    )}
                  </span>
                  {c.status === "paused" && c.pauseReason && <span className="text-ink-700">“{c.pauseReason}”</span>}
                </span>
              ),
            },
            {
              label: "Raised",
              value: (
                <span className="flex flex-col gap-2">
                  <span className="tabular">
                    {formatCents(c.poolCents)} of {formatCents(c.targetCapCents)} · {raisedPercent(c)}%
                  </span>
                  <span className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-sand-100" aria-hidden="true">
                    <span className="block h-full rounded-full bg-pine-700" style={{ width: `${raisedPercent(c)}%` }} />
                  </span>
                </span>
              ),
            },
            { label: "Investors", value: formatNumber(c.investorCount) },
            { label: "Opens", value: <LocalTime iso={c.startsAt} /> },
            {
              label: "Closes",
              value: (
                <span>
                  <LocalTime iso={c.endsAt} /> <span className="text-ink-500">({relativeTo(c.endsAt, now)})</span>
                </span>
              ),
            },
            { label: "Running now", value: `${formatCents(c.runningCents)} in ${formatNumber(c.runningCount)} ${c.runningCount === 1 ? "investment" : "investments"}` },
            { label: "Watching", value: formatNumber(c.watcherCount) },
            ...(admin ? [{ label: "Pauses in 30 days", value: formatNumber(c.pausesLast30Days) }] : []),
          ]}
        />
      </Panel>

      <CampaignActions product={p} allowed={allowed} companyId={companyId} now={now} />

      <Panel title="Requests">
        {requests.ok ? <RequestList requests={mine} mode={admin ? "admin" : "company"} now={now} /> : <ErrorState title="Requests didn't load" message={requests.error.message} />}
      </Panel>
    </>
  );
}

/** A46 for one company, as a plain list like A45. */
async function productRequests(companyId: string) {
  const res = await getAdminRequests({ companyId });
  return res.ok ? { ok: true as const, data: res.data.data } : res;
}
