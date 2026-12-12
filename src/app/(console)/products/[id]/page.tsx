import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CampaignActions } from "@/components/products/CampaignActions";
import { ProductForm } from "@/components/products/ProductForm";
import { ProductReview } from "@/components/products/ProductReview";
import { RequestList } from "@/components/products/RequestList";
import { RoundPanel } from "@/components/products/RoundPanel";
import { QuestionList } from "@/components/content/QuestionList";
import { UpdateList } from "@/components/content/UpdateList";
import { RevenueChart } from "@/components/sales/Charts";
import { TestControls } from "@/components/investments/TestControls";
import { SalesData } from "@/components/sales/SalesData";
import { UnitValue } from "@/components/sales/UnitValue";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn, type SignedInConsole } from "@/components/shell/SignedIn";
import { DetailSkeleton } from "@/components/shell/Skeletons";
import { ButtonLink, EmptyState, ErrorState, Facts, LocalTime, Notice, Panel, StatGrid, StatTile, StatusBadge } from "@/components/ui";
import { getQuestions, getUpdates } from "@/lib/api/content-data";
import { getAdminRequests, getCompanyRequests, getProduct } from "@/lib/api/product-data";
import { getCandles, getFormula, getSales } from "@/lib/api/sales-data";
import { seesCompany } from "@/lib/auth/require-staff";
import { can, showsTestControls } from "@/lib/permissions";
import { campaignActions, raisedPercent, relativeTo } from "@/lib/products/campaign";
import { formKey, isEditableDraft, missingForReview } from "@/lib/products/form";
import { campaignStatus, reviewStatus } from "@/lib/products/labels";
import { dailyRevenue } from "@/lib/sales/form";
import { lastDays } from "@/lib/sales/period";
import { requestTime } from "@/lib/utils/clock";
import { cn } from "@/lib/utils/cn";
import { formatCents, formatNumber } from "@/lib/utils/format";
import type { StaffUser } from "@/types/auth";
import type { ProductAdmin } from "@/types/products";

export const metadata: Metadata = { title: "Product" };

const TABS = [
  { key: "details", label: "Details" },
  { key: "campaign", label: "Campaign" },
  { key: "sales", label: "Sales data" },
  { key: "updates", label: "Updates" },
  { key: "questions", label: "Questions" },
] as const;
type Tab = (typeof TABS)[number]["key"];

const tabOf = (value: unknown): Tab => TABS.find((t) => t.key === value)?.key ?? "details";

/**
 * One product, the same page for the company and the admin (plan, "Product
 * page"): Details (flow F5), Campaign with its requests (flow F6), Sales data
 * with the unit value (F8, F8a, F8b), Updates and Questions (F9). An
 * admin who isn't acting as the company opens it from the Products list,
 * whose link carries `?company=`, and reads it as that company (rule S8).
 */
export default function ProductPage({ params, searchParams }: PageProps<"/products/[id]">) {
  return <SignedIn fallback={<DetailSkeleton />}>{(c) => <Product console={c} params={params} searchParams={searchParams} />}</SignedIn>;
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
  const tab = tabOf(query.tab);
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
        avatar={{ name: p.name, imageUrl: p.imageUrl }}
        meta={
          <>
            <span>{p.company.name}</span>
            <StatusBadge tone={review.tone}>{review.label}</StatusBadge>
            {p.campaign && <StatusBadge tone={campaignStatus(p.campaign.status).tone}>{campaignStatus(p.campaign.status).label}</StatusBadge>}
            {p.fundingModel === "round" && <StatusBadge tone="neutral">Funding round</StatusBadge>}
          </>
        }
      />

      <ProductTiles product={p} now={now} />

      <nav aria-label="Product sections" className="mt-6 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-mist-200">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={tabHref(t.key)}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex min-h-11 items-center border-b-2 px-4 text-sm font-medium whitespace-nowrap",
              tab === t.key ? "border-green-500 font-semibold text-ink-900" : "border-transparent text-ink-500 hover:text-ink-900",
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
            {!asCompany && (p.reviewStatus === "in_review" || p.reviewStatus === "draft") && <ProductReview productId={p.id} productName={p.name} inReview={p.reviewStatus === "in_review"} missing={missingForReview(p)} companyName={p.company.name} companyDebtCents={p.companyDebtCents} />}
            {!asCompany && <Notice tone="info">To change this product yourself, act as {p.company.name} from its company page.</Notice>}
            <ProductForm
              key={formKey(p)}
              product={p}
              editable={asCompany && !suspended && p.reviewStatus !== "in_review" && can(user, "product.edit_draft")}
              canSubmit={asCompany && can(user, "product.submit") && isEditableDraft(p)}
              canRequest={asCompany && can(user, "campaign.request")}
              direct={direct}
            />
          </>
        ) : tab === "campaign" ? (
          <CampaignTab product={p} allowed={allowed} companyId={companyId} now={now} outside={!asCompany} admin={direct} movesMoney={direct && can(user, "company.funding")} />
        ) : !p.campaign ? (
          <EmptyState icon={tab === "sales" ? "coins" : tab === "updates" ? "document" : "quote"} title="Not open to investors yet">
            {tab === "sales" ? "Sales data" : tab === "updates" ? "Updates" : "Questions"} start once an admin approves the product.
          </EmptyState>
        ) : tab === "sales" ? (
          <SalesTab product={p} user={user} companyId={companyId} now={now} suspended={suspended} cursor={typeof query.cursor === "string" ? query.cursor : null} tabHref={tabHref("sales")} />
        ) : tab === "updates" ? (
          <UpdatesTab product={p} user={user} companyId={companyId} suspended={suspended} />
        ) : (
          <QuestionsTab product={p} user={user} companyId={companyId} now={now} suspended={suspended} />
        )}
      </div>
    </ConsolePage>
  );
}

/**
 * The figures an admin looks for first: money raised against the target,
 * investors, when the campaign closes and the investors' share. Before
 * approval they show what the company proposed.
 */
function ProductTiles({ product: p, now }: { product: ProductAdmin; now: number }) {
  const c = p.campaign;
  const target = c ? c.targetCapCents : p.proposedCampaign.targetCapCents;
  const ends = c ? c.endsAt : p.proposedCampaign.endsAt;
  const share = p.investorSharePercent;
  return (
    <StatGrid className="mt-6">
      <StatTile
        label="Raised"
        value={c ? formatCents(c.poolCents) : "—"}
        hint={target === null ? "No target set" : c ? `${raisedPercent(c)}% of ${formatCents(target)}` : `Target ${formatCents(target)}`}
        icon="coins"
        tone="green"
      />
      <StatTile label="Investors" value={c ? c.investorCount : "—"} hint={c ? `${formatNumber(c.watcherCount)} watching` : "Opens after approval"} icon="users" />
      <StatTile
        label={c && Date.parse(c.endsAt) < now ? "Closed" : "Closes"}
        value={ends ? relativeTo(ends, now) : "—"}
        hint={ends ? (c ? "Campaign end" : "Proposed end") : "No end date yet"}
        icon="calendar"
        tone={c && c.status === "paused" ? "caution" : "navy"}
      />
      <StatTile label="Investors' share" value={share === null ? "—" : `${share}%`} hint="Of sales paid out" icon="chart" />
    </StatGrid>
  );
}

async function CampaignTab({
  product: p,
  allowed,
  companyId,
  now,
  outside,
  admin,
  movesMoney,
}: {
  product: ProductAdmin;
  allowed: ReturnType<typeof campaignActions>;
  companyId?: string;
  now: number;
  /** An admin who isn't acting as the company: reads requests with the admin list (A46). */
  outside: boolean;
  /** Any admin decides requests (A47, A48); a company cancels its own. */
  admin: boolean;
  /** Records a funding round's money sent and paid back (A125, A126). */
  movesMoney: boolean;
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
                  <span className="h-2 w-full max-w-xs overflow-hidden rounded-full bg-mist-100" aria-hidden="true">
                    <span className="block h-full rounded-full bg-green-500" style={{ width: `${raisedPercent(c)}%` }} />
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

      {p.fundingModel === "round" && <RoundPanel product={p} now={now} admin={movesMoney} />}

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

/**
 * Sales data (flows F8, F8a, F8b): when data last came in, revenue by day,
 * every period with "Edit" (or "Fix…" once paid out), then the unit value
 * formula and candles. 30 days at a time; older rows page by cursor.
 */
async function SalesTab({
  product: p,
  user,
  companyId,
  now,
  suspended,
  cursor,
  tabHref,
}: {
  product: ProductAdmin;
  user: StaffUser;
  companyId?: string;
  now: number;
  suspended: boolean;
  cursor: string | null;
  tabHref: string;
}) {
  const range = lastDays(30, now);
  const [sales, formula, candles] = await Promise.all([
    getSales(p.id, range.from, range.to, cursor, companyId),
    getFormula(p.id, companyId),
    getCandles(p.id, range.from, range.to, companyId),
  ]);
  const rows = sales.ok ? sales.data.data : [];
  const interval = formula.ok ? formula.data.interval : (rows[0]?.interval ?? null);
  const direct = user.kind === "admin";
  const status = sales.ok ? sales.data.status : null;
  const olderHref = sales.ok && sales.data.nextCursor ? `${tabHref}&cursor=${encodeURIComponent(sales.data.nextCursor)}` : null;

  return (
    <>
      {showsTestControls(user) && (
        <div className="mb-6">
          <TestControls target={{ kind: "product", id: p.id }} />
        </div>
      )}
      <Panel
        title="Sales data"
        actions={
          status?.lastPeriod ? (
            <span className="flex flex-wrap items-center gap-2 text-sm text-ink-500">
              Last data: <LocalTime iso={status.lastPeriod} />
              <StatusBadge tone={status.late ? "danger" : "success"}>{status.late ? "Late" : "On time"}</StatusBadge>
            </span>
          ) : undefined
        }
      >
        {!sales.ok ? (
          <ErrorState title="Sales data didn't load" message={sales.error.message} />
        ) : !interval ? (
          <ErrorState title="The unit value formula didn't load" message={formula.ok ? "Try again in a moment." : formula.error.message} />
        ) : (
          <div className="flex flex-col gap-6">
            {status?.late && (
              <Notice tone="caution">
                Data is late
                {status.expectedBy ? (
                  <>
                    {" "}
                    (expected by <LocalTime iso={status.expectedBy} />)
                  </>
                ) : null}
                . Investors see “Last updated” instead of live figures until it comes in.
              </Notice>
            )}
            {!cursor && <RevenueChart days={dailyRevenue(rows, 30, now)} />}
            <SalesData
              productId={p.id}
              rows={rows}
              interval={interval}
              investorSharePercent={p.investorSharePercent}
              allowed={{
                write: can(user, "sales.write") && !suspended,
                correct: direct || (can(user, "campaign.request") && !suspended),
                release: can(user, "sales.release"),
              }}
              direct={direct}
              companyId={companyId}
              now={now}
            />
            {(olderHref || cursor) && (
              <div className="flex gap-2">
                {cursor && <ButtonLink href={tabHref}>Newest</ButtonLink>}
                {olderHref && <ButtonLink href={olderHref}>Older rows</ButtonLink>}
              </div>
            )}
          </div>
        )}
      </Panel>

      {formula.ok ? (
        candles.ok ? (
          <UnitValue
            productId={p.id}
            formula={formula.data}
            candles={candles.data}
            admin={can(user, "unit_value.edit")}
            marginSet={p.metrics.marginPercent !== null}
            now={now}
            range={range}
          />
        ) : (
          <ErrorState title="The unit value didn't load" message={candles.error.message} />
        )
      ) : (
        sales.ok && interval && <ErrorState title="The unit value formula didn't load" message={formula.error.message} />
      )}
    </>
  );
}

/** Updates (flow F9): published at once; an admin can hide one. */
async function UpdatesTab({ product: p, user, companyId, suspended }: { product: ProductAdmin; user: StaffUser; companyId?: string; suspended: boolean }) {
  const res = await getUpdates(p.id, companyId);
  if (!res.ok) return <ErrorState title="Updates didn't load" message={res.error.message} />;
  return <UpdateList productId={p.id} updates={res.data} canWrite={can(user, "content.write") && !suspended} canModerate={can(user, "content.moderate")} companyId={companyId} />;
}

/** Questions on this product (flow F9), unanswered first. */
async function QuestionsTab({ product: p, user, companyId, now, suspended }: { product: ProductAdmin; user: StaffUser; companyId?: string; now: number; suspended: boolean }) {
  const res = await getQuestions({ status: null, productId: p.id }, companyId);
  if (!res.ok) return <ErrorState title="Questions didn't load" message={res.error.message} />;
  return (
    <QuestionList
      questions={res.data}
      canAnswer={can(user, "content.write") && !suspended}
      canModerate={can(user, "content.moderate")}
      companyId={companyId}
      now={now}
      emptyText="When investors ask about this product, their questions show here."
    />
  );
}
