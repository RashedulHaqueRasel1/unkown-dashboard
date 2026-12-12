import type { Metadata } from "next";
import { InvestmentTable, NoInvestments } from "@/components/investments/InvestmentTable";
import { RowsSkeleton } from "@/components/investors/InvestorSkeletons";
import { SignedIn } from "@/components/shell/SignedIn";
import { ButtonLink, EmptyState, ErrorState } from "@/components/ui";
import { getInvestorInvestments } from "@/lib/api/investment-data";
import { can } from "@/lib/permissions";

export const metadata: Metadata = { title: "Investor · Investments" };

/** How many investments the tab lists before "See all". */
const INVESTMENT_ROWS = 25;

/** The investor's investments (A97 by investor), newest first, each opening its page. */
export default function InvestorInvestmentsPage({ params }: PageProps<"/investors/[id]/investments">) {
  return (
    <SignedIn area="admin" permission="investor.read" fallback={<RowsSkeleton />}>
      {({ user }) => <Investments params={params} canSee={can(user, "investment.read")} />}
    </SignedIn>
  );
}

async function Investments({ params, canSee }: { params: PageProps<"/investors/[id]/investments">["params"]; canSee: boolean }) {
  if (!canSee) return <EmptyState icon="briefcase" title="Not for your role">Investments need the investments permission.</EmptyState>;
  const { id } = await params;
  const res = await getInvestorInvestments(id, INVESTMENT_ROWS);
  if (!res.ok) return <ErrorState title="Investments didn't load" message={res.error.message} />;
  const more = res.data.nextCursor !== null || (res.data.total ?? 0) > res.data.data.length;
  return (
    <div className="flex flex-col gap-4">
      <InvestmentTable
        rows={res.data.data}
        showInvestor={false}
        empty={<NoInvestments title="No investments yet">Their investments show here once they put money in.</NoInvestments>}
      />
      {more && (
        <div>
          <ButtonLink href={`/investments?investorId=${encodeURIComponent(id)}`}>See all their investments</ButtonLink>
        </div>
      )}
    </div>
  );
}
