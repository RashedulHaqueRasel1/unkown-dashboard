import type { Metadata } from "next";
import { PanelsSkeleton } from "@/components/investors/InvestorSkeletons";
import { WalletTab } from "@/components/investors/WalletTab";
import { InvestorMoney } from "@/components/money/InvestorMoney";
import { SignedIn } from "@/components/shell/SignedIn";
import { ErrorState } from "@/components/ui";
import { getInvestor } from "@/lib/api/investor-data";
import { getInvestorDeposits, getInvestorWithdrawals } from "@/lib/api/money-data";
import { can } from "@/lib/permissions";
import type { StaffUser } from "@/types/auth";

export const metadata: Metadata = { title: "Investor · Wallet" };

/** How many deposits and withdrawals the tab lists. */
const MONEY_ROWS = 10;

/** The balance and Adjust balance, then the investor's deposits and withdrawals for the admins who can see them. */
export default function InvestorWalletPage({ params }: PageProps<"/investors/[id]/wallet">) {
  return (
    <SignedIn area="admin" permission="investor.read" fallback={<PanelsSkeleton />}>
      {({ user }) => <Wallet params={params} user={user} />}
    </SignedIn>
  );
}

async function Wallet({ params, user }: { params: PageProps<"/investors/[id]/wallet">["params"]; user: StaffUser }) {
  const { id } = await params;
  const [investor, deposits, withdrawals] = await Promise.all([
    getInvestor(id),
    can(user, "deposit.manage") ? getInvestorDeposits(id, MONEY_ROWS) : null,
    can(user, "withdrawal.approve") ? getInvestorWithdrawals(id, MONEY_ROWS) : null,
  ]);
  if (!investor.ok) return investor.status === 404 ? null : <ErrorState title="The wallet didn't load" message={investor.error.message} />;
  return (
    <div className="flex flex-col gap-6">
      <WalletTab investor={investor.data} canAdjust={can(user, "investor.adjust_balance")} />
      <InvestorMoney deposits={deposits} withdrawals={withdrawals} />
    </div>
  );
}
