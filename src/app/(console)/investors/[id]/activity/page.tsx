import type { Metadata } from "next";
import { ActivityList } from "@/components/investors/ActivityList";
import { RowsSkeleton } from "@/components/investors/InvestorSkeletons";
import { SignedIn } from "@/components/shell/SignedIn";
import { ButtonLink, ErrorState } from "@/components/ui";
import { getInvestorActivity } from "@/lib/api/investor-data";

export const metadata: Metadata = { title: "Investor · Activity" };

/** What happened on the account, newest first, from the audit log. */
export default function InvestorActivityPage({ params, searchParams }: PageProps<"/investors/[id]/activity">) {
  return (
    <SignedIn area="admin" permission="investor.read" fallback={<RowsSkeleton rows={8} />}>
      {() => <Activity params={params} searchParams={searchParams} />}
    </SignedIn>
  );
}

async function Activity({ params, searchParams }: Pick<PageProps<"/investors/[id]/activity">, "params" | "searchParams">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const cursor = typeof query.cursor === "string" ? query.cursor.slice(0, 500) : null;
  const res = await getInvestorActivity(id, cursor);
  if (!res.ok) return <ErrorState title="Activity didn't load" message={res.error.message} />;
  return (
    <div className="flex flex-col gap-4">
      <ActivityList entries={res.data.data} />
      {res.data.nextCursor && (
        <div>
          <ButtonLink href={`/investors/${encodeURIComponent(id)}/activity?cursor=${encodeURIComponent(res.data.nextCursor)}`}>Older</ButtonLink>
        </div>
      )}
    </div>
  );
}
