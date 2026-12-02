import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { KycPanel } from "@/components/investors/KycPanel";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ErrorState, Notice } from "@/components/ui";
import { getKycQueue, getKycReview, getRejectReasons } from "@/lib/api/investor-data";
import { nextInQueue } from "@/lib/investors/form";

export const metadata: Metadata = { title: "Identity check" };

/**
 * One identity check from the queue (flow F11). After a decision it opens
 * the next one waiting, so a reviewer works down the queue without going back.
 */
export default function IdentityCheckPage({ params }: PageProps<"/identity-checks/[investorId]">) {
  return <SignedIn area="admin" permission="kyc.review">{() => <Review params={params} />}</SignedIn>;
}

async function Review({ params }: { params: PageProps<"/identity-checks/[investorId]">["params"] }) {
  const { investorId } = await params;
  const back = { href: "/identity-checks", label: "Identity checks" };
  const [review, reasons, queue] = await Promise.all([getKycReview(investorId), getRejectReasons(), getKycQueue("pending", null)]);
  if (!review.ok && review.status === 404) notFound();
  if (!review.ok) {
    return (
      <ConsolePage>
        <PageHeader title="Identity check" back={back} />
        <ErrorState title="This identity check didn't load" message={review.error.message} />
      </ConsolePage>
    );
  }

  const r = review.data;
  const fromQueue = queue.ok ? queue.data.data.find((k) => k.investorId === investorId) : undefined;
  const name = r.personal?.fullName ?? fromQueue?.fullName ?? "This investor";
  const next = queue.ok ? nextInQueue(queue.data.data.map((k) => k.investorId), investorId) : null;

  return (
    <ConsolePage>
      <PageHeader
        title={name}
        back={back}
        meta={
          <>
            <Link href={`/investors/${encodeURIComponent(investorId)}`} className="underline underline-offset-4 hover:text-ink-900">
              Open their investor page
            </Link>
            {next && (
              <Link href={`/identity-checks/${encodeURIComponent(next)}`} className="underline underline-offset-4 hover:text-ink-900">
                Skip to the next one
              </Link>
            )}
          </>
        }
      />
      <div className="mt-6 flex flex-col gap-4">
        {!reasons.ok && <Notice tone="caution">The list of reject reasons didn&apos;t load. You can still write your own.</Notice>}
        <KycPanel
          investorId={investorId}
          name={name}
          review={r}
          reasons={reasons.ok ? reasons.data : []}
          canDecide
          nextHref={next ? `/identity-checks/${encodeURIComponent(next)}` : "/identity-checks"}
        />
      </div>
    </ConsolePage>
  );
}
