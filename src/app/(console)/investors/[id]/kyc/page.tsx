import type { Metadata } from "next";
import { KycPanel } from "@/components/investors/KycPanel";
import { KycSkeleton } from "@/components/investors/InvestorSkeletons";
import { SignedIn } from "@/components/shell/SignedIn";
import { EmptyState, ErrorState, Notice } from "@/components/ui";
import { getKycReview, getRejectReasons } from "@/lib/api/investor-data";
import { can } from "@/lib/permissions";

export const metadata: Metadata = { title: "Investor · Identity check" };

/** The investor's identity check, the same panel as the review queue. No check sent yet is a 404 from the API. */
export default function InvestorKycPage({ params }: PageProps<"/investors/[id]/kyc">) {
  return (
    <SignedIn area="admin" permission="investor.read" fallback={<KycSkeleton />}>
      {({ user }) => <Kyc params={params} canDecide={can(user, "kyc.review")} />}
    </SignedIn>
  );
}

async function Kyc({ params, canDecide }: { params: PageProps<"/investors/[id]/kyc">["params"]; canDecide: boolean }) {
  const { id } = await params;
  const [review, reasons] = await Promise.all([getKycReview(id), getRejectReasons()]);
  // No check at all (404), or one they started but haven't sent.
  if ((!review.ok && review.status === 404) || (review.ok && review.data.status === "not_started")) {
    return (
      <EmptyState icon="fingerprint" title="No identity check yet">
        They haven&apos;t sent their documents. They need to before they can invest.
      </EmptyState>
    );
  }
  if (!review.ok) return <ErrorState title="The identity check didn't load" message={review.error.message} />;
  const name = review.data.personal?.fullName ?? "This investor";
  return (
    <div className="flex flex-col gap-4">
      {!reasons.ok && <Notice tone="caution">The list of reject reasons didn&apos;t load. You can still write your own.</Notice>}
      <KycPanel investorId={id} name={name} review={review.data} reasons={reasons.ok ? reasons.data : []} canDecide={canDecide} />
    </div>
  );
}
