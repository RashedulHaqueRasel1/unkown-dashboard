import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { WithdrawalDecision } from "@/components/money/WithdrawalDecision";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { DetailSkeleton } from "@/components/shell/Skeletons";
import { ErrorState, Facts, LocalTime, Panel, StatusBadge } from "@/components/ui";
import { getWithdrawal, getWithdrawals } from "@/lib/api/money-data";
import { nextInQueue } from "@/lib/investors/form";
import { kycStatus } from "@/lib/investors/labels";
import { coinOn, flagTone, reviewStatus, withdrawalWaitTone } from "@/lib/money/labels";
import { DEFAULT_PAGE_SIZE } from "@/lib/tables/query";
import { requestTime } from "@/lib/utils/clock";
import { cn } from "@/lib/utils/cn";
import { formatCents, formatDate, waitingFor } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Withdrawal" };

/**
 * One withdrawal's review (flow F13, A88): warnings first, then the money,
 * the address and the investor's history. After approving or rejecting, the
 * next waiting one opens.
 */
export default function WithdrawalPage({ params }: PageProps<"/withdrawals/[id]">) {
  return <SignedIn fallback={<DetailSkeleton tiles={false} />} area="admin" permission="withdrawal.approve">{() => <Review params={params} />}</SignedIn>;
}

/** A fee as taken off: "−$1.00", or "$0.00" when there's none. */
const minus = (cents: number) => (cents ? `−${formatCents(cents)}` : formatCents(0));

const WAITING = { status: null, q: null, sort: null, cursor: null, limit: DEFAULT_PAGE_SIZE };

async function Review({ params }: { params: PageProps<"/withdrawals/[id]">["params"] }) {
  const { id } = await params;
  const back = { href: "/withdrawals", label: "Withdrawals" };
  const [res, queue, now] = await Promise.all([getWithdrawal(id), getWithdrawals(WAITING), requestTime()]);
  if (!res.ok && res.status === 404) notFound();
  if (!res.ok) {
    return (
      <ConsolePage>
        <PageHeader title="Withdrawal" back={back} />
        <ErrorState title="This withdrawal didn't load" message={res.error.message} />
      </ConsolePage>
    );
  }

  const w = res.data;
  const status = reviewStatus(w.reviewStatus);
  const next = queue.ok ? nextInQueue(queue.data.data.map((x) => x.id), w.id) : null;
  const q = w.quote;
  const c = w.crypto;

  return (
    <ConsolePage>
      <PageHeader
        title={`${formatCents(q.amountCents)} to ${w.investor.name}`}
        back={back}
        meta={
          <>
            {w.reviewStatus === "awaiting_review" ? (
              <StatusBadge tone={withdrawalWaitTone(w.createdAt, now)}>{`Waiting ${waitingFor(w.createdAt, now)}`}</StatusBadge>
            ) : (
              <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
            )}
            <span className="tabular">{w.reference}</span>
            <Link href={`/investors/${encodeURIComponent(w.investor.id)}/wallet`} className="underline underline-offset-4 hover:text-ink-900">
              Open their investor page
            </Link>
            {next && (
              <Link href={`/withdrawals/${encodeURIComponent(next)}`} className="underline underline-offset-4 hover:text-ink-900">
                Skip to the next one
              </Link>
            )}
          </>
        }
      />
      <div className="mt-6 flex flex-col gap-6">
        {w.flags.length > 0 && (
          <ul className="flex flex-col gap-2" aria-label="Warnings">
            {w.flags.map((f) => (
              <li
                key={f.code}
                className={cn(
                  "flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3 text-sm",
                  f.level === "alert" ? "border-danger-700/20 bg-danger-50 text-danger-700" : "border-caution-700/25 bg-caution-50 text-caution-700",
                )}
              >
                <StatusBadge tone={flagTone(f)}>{f.level === "alert" ? "Look closely" : "Check"}</StatusBadge>
                <span>{f.message}</span>
              </li>
            ))}
          </ul>
        )}

        <WithdrawalDecision withdrawal={w} nextHref={next ? `/withdrawals/${encodeURIComponent(next)}` : "/withdrawals"} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="Money">
            <Facts
              items={[
                { label: "Asked for", value: <span className="tabular">{formatCents(q.amountCents)}</span> },
                { label: "Of which profit", value: <span className="tabular">{formatCents(q.profitPartCents)}</span> },
                { label: "Withdrawal fee", value: <span className="tabular">{minus(q.withdrawalFeeCents)}</span> },
                { label: "Network fee", value: <span className="tabular">{minus(q.networkFeeCents)}</span> },
                { label: "Investor receives", value: <span className="font-semibold tabular">{formatCents(q.receiveCents)}</span> },
                { label: "Asked", value: <LocalTime iso={w.createdAt} /> },
              ]}
            />
            <p className="mt-4 text-xs text-ink-500">The investor confirmed these numbers. Fees are worked out by the backend; admins don&apos;t change them.</p>
          </Panel>

          <Panel title="Address">
            <Facts
              items={[
                { label: "Their name for it", value: w.address.name },
                { label: "Coin and network", value: coinOn(w.address.asset, w.address.network) },
                { label: "Address", value: <span className="font-mono text-[13px] break-all">{w.address.address}</span> },
                { label: "Added", value: <LocalTime iso={w.address.addedAt} /> },
                {
                  label: "Added by",
                  value: w.address.addedBy === "support" ? <StatusBadge tone="caution">Support, not the investor</StatusBadge> : "The investor",
                },
              ]}
            />
          </Panel>

          <Panel title="Investor">
            <Facts
              items={[
                { label: "Name", value: w.investor.name },
                { label: "Joined", value: w.investor.joinedAt ? formatDate(w.investor.joinedAt) : "Not known" },
                { label: "Identity check", value: <StatusBadge tone={kycStatus(w.investor.kycStatus).tone}>{kycStatus(w.investor.kycStatus).label}</StatusBadge> },
                { label: "Deposited in all", value: <span className="tabular">{formatCents(w.history.depositedCents)}</span> },
                { label: "Invested in all", value: <span className="tabular">{formatCents(w.history.investedCents)}</span> },
                { label: "Withdrawn before", value: <span className="tabular">{formatCents(w.history.withdrawnCents)}</span> },
                { label: "Last withdrawal", value: w.history.lastWithdrawalAt ? <LocalTime iso={w.history.lastWithdrawalAt} /> : "This is the first" },
              ]}
            />
          </Panel>

          <Panel title="Decision">
            <Facts
              items={[
                { label: "Status", value: <StatusBadge tone={status.tone}>{status.label}</StatusBadge> },
                { label: "Decided by", value: w.decidedBy ? w.decidedBy.name : "Nobody yet" },
                ...(w.decidedAt ? [{ label: "Decided", value: <LocalTime iso={w.decidedAt} /> }] : []),
                ...(w.rejectionReason ? [{ label: "Reason sent to the investor", value: w.rejectionReason }] : []),
                ...(w.holdNote ? [{ label: "Hold note (staff only)", value: w.holdNote }] : []),
                ...(c?.txHash
                  ? [
                      {
                        label: "Transaction hash",
                        value: (
                          <span className="flex flex-col gap-1">
                            <span className="font-mono text-[13px] break-all">{c.txHash}</span>
                            {c.explorerUrl && (
                              <a href={c.explorerUrl} target="_blank" rel="noreferrer noopener" className="underline underline-offset-4">
                                View on blockchain
                              </a>
                            )}
                          </span>
                        ),
                      },
                    ]
                  : []),
              ]}
            />
          </Panel>
        </div>
      </div>
    </ConsolePage>
  );
}
