import type { Metadata } from "next";
import { WithdrawalQueue } from "@/components/money/WithdrawalQueue";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ListFooter, ListToolbar } from "@/components/tables/ListToolbar";
import { EmptyState, ErrorState, StatGrid, StatTile } from "@/components/ui";
import { getWithdrawals } from "@/lib/api/money-data";
import { WITHDRAWAL_TABS } from "@/lib/money/labels";
import { MONEY_LIST_FILTERS, WITHDRAWAL_QUERY } from "@/lib/money/query";
import { can } from "@/lib/permissions";
import { countTotals } from "@/lib/tables/counts";
import { listHref, parseListQuery } from "@/lib/tables/query";
import { requestTime } from "@/lib/utils/clock";
import type { StaffUser } from "@/types/auth";

export const metadata: Metadata = { title: "Withdrawals" };

const PATH = "/withdrawals";

/**
 * Every withdrawal waits for an admin (flow F13, A87). Oldest first; waiting
 * over an hour is amber, over six red.
 */
export default function WithdrawalsPage({ searchParams }: PageProps<"/withdrawals">) {
  return <SignedIn area="admin" permission="withdrawal.approve">{({ user }) => <Withdrawals user={user} searchParams={searchParams} />}</SignedIn>;
}

async function Withdrawals({ user, searchParams }: { user: StaffUser; searchParams: PageProps<"/withdrawals">["searchParams"] }) {
  const query = parseListQuery(await searchParams, WITHDRAWAL_QUERY);
  const [res, now, n] = await Promise.all([
    getWithdrawals(query),
    requestTime(),
    countTotals(getWithdrawals, { waiting: {}, onHold: { status: "on_hold" }, sending: { status: "approved" }, completed: { status: "completed" }, all: { status: "all" } }),
  ]);
  const tab = (status: string | null) => listHref(PATH, query, { status });
  const waiting = query.status === null;
  const filtered = Boolean(query.q || Object.keys(query.filters ?? {}).length);

  return (
    <ConsolePage>
      <PageHeader title="Withdrawals" meta="We check every withdrawal before it's sent, whatever the amount. Investors are told it usually takes a few hours." />
      <StatGrid className="mt-6">
        <StatTile label="Waiting for review" value={n.waiting} hint={n.waiting ? "Oldest first" : "Nothing to check"} icon="clock" tone={n.waiting ? "caution" : "green"} href={tab(null)} current={query.status === null} />
        <StatTile label="On hold" value={n.onHold} hint="Held to look closer" icon="lock" tone={n.onHold ? "caution" : "navy"} href={tab("on_hold")} current={query.status === "on_hold"} />
        <StatTile label="Approved, sending" value={n.sending} hint="On their way" icon="arrowRight" href={tab("approved")} current={query.status === "approved"} />
        <StatTile label="Completed" value={n.completed} hint={n.all === null ? "Arrived" : `Of ${n.all.toLocaleString("en")} in all`} icon="check" href={tab("completed")} current={query.status === "completed"} />
      </StatGrid>
      <div className="mt-8">
        <ListToolbar
          pathname={PATH}
          query={query}
          statuses={WITHDRAWAL_TABS}
          sorts={[]}
          searchLabel="Investor, reference, address or hash"
          filters={MONEY_LIST_FILTERS}
          counts={{ "": n.waiting, on_hold: n.onHold, approved: n.sending, completed: n.completed, all: n.all }}
        />
      </div>
      <div className="mt-5 flex flex-col gap-4">
        {res.ok ? (
          <>
            <WithdrawalQueue
              rows={res.data.data}
              now={now}
              waiting={waiting}
              canApprove={can(user, "withdrawal.approve")}
              empty={
                <EmptyState icon="wallet" title={waiting && !filtered ? "Nothing waiting" : "No withdrawals match"}>
                  {waiting && !filtered ? "New withdrawals show here, oldest first." : "Try another tab, coin or date."}
                </EmptyState>
              }
            />
            <ListFooter pathname={PATH} query={query} count={res.data.data.length} total={res.data.total} nextCursor={res.data.nextCursor} />
          </>
        ) : (
          <ErrorState title="Withdrawals didn't load" message={res.error.message} />
        )}
      </div>
    </ConsolePage>
  );
}
