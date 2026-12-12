import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DepositActions } from "@/components/money/DepositActions";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { DetailSkeleton } from "@/components/shell/Skeletons";
import { ErrorState, Facts, LocalTime, Notice, Panel, StatusBadge } from "@/components/ui";
import { getDeposit } from "@/lib/api/money-data";
import { coinOn, depositStatus } from "@/lib/money/labels";
import { formatCents } from "@/lib/utils/format";
import type { DepositAdmin } from "@/types/money";

export const metadata: Metadata = { title: "Deposit" };

/** What the decided rules mean for this deposit, in a line. */
const EXPLAIN: Partial<Record<DepositAdmin["adminStatus"], string>> = {
  confirming: "Seen on the blockchain, waiting for confirmations. It's credited once they're in.",
  below_minimum: "Under the $20 minimum, so it was never credited and is never returned (decided). The investor's deposit screen says so before showing the address.",
  wrong_network: "Sent on a coin or network the address doesn't take, so it can't be recovered (decided). Nothing was credited.",
  duplicate: "The provider reported this transaction hash twice. It was credited once; this copy is ignored.",
  reversed: "Credited by mistake, then taken back out of the investor's Available.",
  unmatched: "The provider received these coins but couldn't tie them to an investor. If an investor sends you the hash, match it to them.",
};

/** One deposit (flow F12, A84), with "Match to investor" or "Reverse" where they apply. */
export default function DepositPage({ params }: PageProps<"/deposits/[id]">) {
  return <SignedIn fallback={<DetailSkeleton tiles={false} />} area="admin" permission="deposit.manage">{() => <Deposit params={params} />}</SignedIn>;
}

async function Deposit({ params }: { params: PageProps<"/deposits/[id]">["params"] }) {
  const { id } = await params;
  const back = { href: "/deposits", label: "Deposits" };
  const res = await getDeposit(id);
  if (!res.ok && res.status === 404) notFound();
  if (!res.ok) {
    return (
      <ConsolePage>
        <PageHeader title="Deposit" back={back} />
        <ErrorState title="This deposit didn't load" message={res.error.message} />
      </ConsolePage>
    );
  }

  const d = res.data;
  const status = depositStatus(d.adminStatus);
  const c = d.crypto;
  const explain = EXPLAIN[d.adminStatus];

  return (
    <ConsolePage>
      <PageHeader
        title={`${formatCents(d.amountCents)} deposit`}
        back={back}
        meta={
          <>
            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
            <span className="tabular">{d.reference}</span>
            {d.investor && (
              <Link href={`/investors/${encodeURIComponent(d.investor.id)}/wallet`} className="underline underline-offset-4 hover:text-ink-900">
                {d.investor.name}
              </Link>
            )}
          </>
        }
      />
      <div className="mt-6 flex flex-col gap-6">
        {explain && <Notice tone={d.adminStatus === "unmatched" || d.adminStatus === "confirming" ? "caution" : "info"}>{explain}</Notice>}
        <DepositActions deposit={d} canReverse />

        <Panel title="Coins">
          <Facts
            items={[
              { label: d.adminStatus === "credited" ? "Amount credited" : "Amount", value: <span className="tabular">{formatCents(d.amountCents)}</span> },
              { label: "Exact amount on chain", value: d.onChainAmount ? <span className="tabular">{`${d.onChainAmount} ${c?.asset ?? ""}`.trim()}</span> : "Not known" },
              { label: "Coin and network", value: c ? coinOn(c.asset, c.network) : "Not known" },
              { label: "Sent to our address", value: c ? <span className="font-mono text-[13px] break-all">{c.address}</span> : "Not known" },
              {
                label: "Transaction hash",
                value: c?.txHash ? (
                  <span className="flex flex-col gap-1">
                    <span className="font-mono text-[13px] break-all">{c.txHash}</span>
                    {c.explorerUrl && (
                      <a href={c.explorerUrl} target="_blank" rel="noreferrer noopener" className="underline underline-offset-4">
                        View on blockchain
                      </a>
                    )}
                  </span>
                ) : (
                  "Not known yet"
                ),
              },
              {
                label: "Confirmations",
                value: c && c.confirmations !== null && c.confirmationsRequired !== null ? <span className="tabular">{`${c.confirmations} of ${c.confirmationsRequired}`}</span> : "Not counted",
              },
            ]}
          />
        </Panel>

        <Panel title="Record">
          <Facts
            items={[
              { label: "Investor", value: d.investor ? `${d.investor.name} (${d.investor.id})` : "No investor found" },
              { label: "Investor sees", value: d.adminStatus === "duplicate" || d.adminStatus === "unmatched" ? "Nothing" : d.status === "completed" ? "Completed" : d.status === "pending" ? "Pending" : d.status === "reversed" ? "Reversed" : "Failed" },
              { label: "Seen", value: <LocalTime iso={d.createdAt} /> },
              { label: "Finished", value: d.completedAt ? <LocalTime iso={d.completedAt} /> : "Not yet" },
              { label: "Payment provider", value: d.provider ? [d.provider.name, d.provider.paymentId].filter(Boolean).join(" · ") : "Not known" },
              { label: "Provider received it", value: d.provider?.receivedAt ? <LocalTime iso={d.provider.receivedAt} /> : "Not known" },
              ...(d.matchedBy ? [{ label: "Matched by hand by", value: d.matchedBy.name }] : []),
              ...(d.note ? [{ label: "Note", value: d.note }] : []),
            ]}
          />
        </Panel>
      </div>
    </ConsolePage>
  );
}
