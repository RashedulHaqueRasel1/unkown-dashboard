import type { Metadata } from "next";
import { InvestmentTable, NoInvestments } from "@/components/investments/InvestmentTable";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ListFooter } from "@/components/tables/ListToolbar";
import { StatusTabs } from "@/components/tables/StatusTabs";
import { ButtonLink, DataTable, EmptyState, ErrorState, LocalTime, StatGrid, StatTile, StatusBadge, type Column } from "@/components/ui";
import { getInvestments, getStuckPayouts } from "@/lib/api/investment-data";
import { PAYOUT_TABS, STUCK_REASONS } from "@/lib/investments/labels";
import { countTotals } from "@/lib/tables/counts";
import { DEFAULT_PAGE_SIZE } from "@/lib/tables/query";
import { formatCents, formatTime, waitingFor } from "@/lib/utils/format";
import { requestTime } from "@/lib/utils/clock";
import type { StuckPayout } from "@/types/investments";

export const metadata: Metadata = { title: "Payouts" };

const PATH = "/payouts";
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/**
 * Payouts (flow F14): the stuck ones first (A99, still calculating two hours
 * after the end), then the ones paid out (A97). Each opens the investment,
 * where a payout can be run by hand.
 */
export default function PayoutsPage({ searchParams }: PageProps<"/payouts">) {
  return <SignedIn area="admin" permission="payout.run">{() => <Payouts searchParams={searchParams} />}</SignedIn>;
}

async function Payouts({ searchParams }: { searchParams: PageProps<"/payouts">["searchParams"] }) {
  const params = await searchParams;
  const tab = first(params.status) === "paid_out" ? "paid_out" : null;
  const cursor = first(params.cursor)?.slice(0, 500) || null;
  const [stuck, n] = await Promise.all([
    getStuckPayouts(null),
    countTotals(getInvestments, { active: { status: "active" }, calculating: { status: "calculating" }, paidOut: { status: "paid_out" } }),
  ]);
  const stuckCount = stuck.ok ? (stuck.data.total ?? stuck.data.data.length) : null;
  const query = { status: tab, q: null, sort: null, cursor: null, limit: DEFAULT_PAGE_SIZE };

  return (
    <ConsolePage>
      <PageHeader title="Payouts" meta="Payouts run by themselves when an investment ends. A payout waiting on sales data for over two hours shows here as stuck." />
      <StatGrid className="mt-6">
        <StatTile label="Stuck" value={stuckCount} hint={stuckCount ? "Need sales data or a hand" : "Nothing stuck"} icon="alert" tone={stuckCount ? "danger" : "green"} href={PATH} current={tab === null} />
        <StatTile label="Calculating" value={n.calculating} hint="Ended, working out the payout" icon="clock" tone={n.calculating ? "caution" : "navy"} href="/investments?status=calculating" />
        <StatTile label="Running" value={n.active} hint="Paid when they end" icon="chart" href="/investments?status=active" />
        <StatTile label="Paid out" value={n.paidOut} hint="Back in investors' wallets" icon="check" href={`${PATH}?status=paid_out`} current={tab === "paid_out"} />
      </StatGrid>
      <div className="mt-8">
        <StatusTabs pathname={PATH} query={query} statuses={PAYOUT_TABS} counts={{ "": stuckCount, paid_out: n.paidOut }} label="Payout lists" />
      </div>
      <div className="mt-6 flex flex-col gap-4">{tab === "paid_out" ? <PaidOut cursor={cursor} /> : <Stuck cursor={cursor} />}</div>
    </ConsolePage>
  );
}

async function Stuck({ cursor }: { cursor: string | null }) {
  const [res, now] = await Promise.all([getStuckPayouts(cursor), requestTime()]);
  if (!res.ok) return <ErrorState title="Stuck payouts didn't load" message={res.error.message} />;

  const columns: Column<StuckPayout>[] = [
    {
      key: "who",
      header: "Investor",
      cell: (s) => (
        <span className="flex flex-col">
          <span className="font-medium text-ink-900">{s.investorName}</span>
          <span className="text-[13px] text-ink-500">{s.product.companyName ? `${s.product.name} · ${s.product.companyName}` : s.product.name}</span>
        </span>
      ),
    },
    { key: "amount", header: "Amount", cell: (s) => formatCents(s.amountCents), numeric: true },
    { key: "reason", header: "Why", cell: (s) => <StatusBadge tone={s.reason === "error" ? "danger" : "caution"}>{STUCK_REASONS[s.reason].label}</StatusBadge> },
    { key: "missing", header: "Missing periods", cell: (s) => (s.missingPeriods.length ? s.missingPeriods.slice(0, 3).map(formatTime).join(", ") + (s.missingPeriods.length > 3 ? ` and ${s.missingPeriods.length - 3} more` : "") : "—"), hideOnPhone: true },
    {
      key: "ended",
      header: "Ended",
      cell: (s) => (
        <span className="flex flex-col">
          <LocalTime iso={s.maturesAt} />
          <span className="text-[13px] text-ink-500">{`${waitingFor(s.maturesAt, now)} ago`}</span>
        </span>
      ),
      hideOnPhone: true,
    },
  ];

  return (
    <>
      <DataTable
        caption="Stuck payouts"
        columns={columns}
        rows={res.data.data}
        rowKey={(s) => s.investmentId}
        href={(s) => `/investments/${encodeURIComponent(s.investmentId)}`}
        empty={<EmptyState icon="bank" title="No stuck payouts">Every investment that ended has been paid out, or is within its first two hours.</EmptyState>}
      />
      {res.data.nextCursor && (
        <div>
          <ButtonLink href={`${PATH}?cursor=${encodeURIComponent(res.data.nextCursor)}`}>More</ButtonLink>
        </div>
      )}
    </>
  );
}

async function PaidOut({ cursor }: { cursor: string | null }) {
  const query = { status: "paid_out", q: null, sort: null, cursor, limit: DEFAULT_PAGE_SIZE };
  const res = await getInvestments(query);
  if (!res.ok) return <ErrorState title="Payouts didn't load" message={res.error.message} />;
  return (
    <>
      <InvestmentTable rows={res.data.data} empty={<NoInvestments title="No payouts yet">Investments show here once they&apos;re paid out.</NoInvestments>} />
      <ListFooter pathname={PATH} query={query} count={res.data.data.length} total={res.data.total} nextCursor={res.data.nextCursor} />
    </>
  );
}
