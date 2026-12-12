import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { KycPanel } from "@/components/investors/KycPanel";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { DetailSkeleton } from "@/components/shell/Skeletons";
import { ButtonLink, ErrorState, Icon, Notice } from "@/components/ui";
import { getKycQueue, getKycReview, getRejectReasons } from "@/lib/api/investor-data";
import { nextInQueue } from "@/lib/investors/form";
import { queuePosition } from "@/lib/investors/kyc-review";

export const metadata: Metadata = { title: "Identity check" };

/**
 * One identity check from the queue (flow F11). After a decision it opens
 * the next one waiting, so a reviewer works down the queue without going back.
 */
export default function IdentityCheckPage({ params }: PageProps<"/identity-checks/[investorId]">) {
  return <SignedIn fallback={<DetailSkeleton tiles={false} />} area="admin" permission="kyc.review">{() => <Review params={params} />}</SignedIn>;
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
  const ids = queue.ok ? queue.data.data.map((k) => k.investorId) : [];
  const next = queue.ok ? nextInQueue(ids, investorId) : null;
  const at = queuePosition(ids, investorId);
  const waitingTotal = queue.ok ? (queue.data.total ?? ids.length) : null;
  const link = (id: string) => `/identity-checks/${encodeURIComponent(id)}`;

  return (
    <ConsolePage>
      <PageHeader
        title="Review identity check"
        back={back}
        meta={
          <Link href={`/investors/${encodeURIComponent(investorId)}`} className="inline-flex items-center gap-1.5 font-medium underline-offset-4 hover:text-ink-900 hover:underline" prefetch={false}>
            <Icon name="user" className="size-4" />
            Open their investor page
          </Link>
        }
        actions={
          at && at.count > 1 ? (
            <nav aria-label="Move through the queue" className="flex gap-2">
              {at.previous && (
                <ButtonLink href={link(at.previous)}>
                  <Icon name="chevronRight" className="size-4 rotate-180" />
                  Previous
                </ButtonLink>
              )}
              {at.next && (
                <ButtonLink href={link(at.next)}>
                  Skip
                  <Icon name="chevronRight" className="size-4" />
                </ButtonLink>
              )}
            </nav>
          ) : null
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
          nextHref={next ? link(next) : "/identity-checks"}
          position={at ? <span className="tabular">{at.index} of {waitingTotal ?? at.count} waiting</span> : null}
        />
      </div>
    </ConsolePage>
  );
}
