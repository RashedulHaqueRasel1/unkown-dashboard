import { notFound } from "next/navigation";
import { TestControls } from "@/components/investments/TestControls";
import { InvestorActions } from "@/components/investors/InvestorActions";
import { InvestorHeaderSkeleton } from "@/components/investors/InvestorSkeletons";
import { InvestorTabs } from "@/components/investors/InvestorTabs";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ErrorState, LocalTime, Notice, StatGrid, StatTile, StatusBadge } from "@/components/ui";
import { getInvestor } from "@/lib/api/investor-data";
import { investorStatus, kycStatus } from "@/lib/investors/labels";
import { can, showsTestControls } from "@/lib/permissions";
import { countryName, formatCents, formatDate } from "@/lib/utils/format";
import type { StaffUser } from "@/types/auth";

const back = { href: "/investors", label: "Investors" };

/**
 * One investor for the admin (plan, "Investor page"; flows F11, F15, F15a).
 * The header and tab bar live here, so moving between tabs loads only the
 * tab: the bar stays put and the tab's skeleton shows at once.
 */
export default function InvestorLayout({ params, children }: LayoutProps<"/investors/[id]">) {
  return (
    <ConsolePage>
      <SignedIn area="admin" permission="investor.read" fallback={<InvestorHeaderSkeleton />}>
        {({ user }) => <Header params={params} user={user} />}
      </SignedIn>
      <InvestorTabs />
      <div className="mt-6">{children}</div>
    </ConsolePage>
  );
}

async function Header({ params, user }: { params: LayoutProps<"/investors/[id]">["params"]; user: StaffUser }) {
  const { id } = await params;
  const res = await getInvestor(id);
  if (!res.ok && res.status === 404) notFound();
  if (!res.ok) {
    return (
      <>
        <PageHeader title="Investor" back={back} />
        <div className="mt-6">
          <ErrorState title="This investor didn't load" message={res.error.message} />
        </div>
      </>
    );
  }

  const i = res.data;
  const status = investorStatus(i.status);
  const kyc = kycStatus(i.kycStatus);

  return (
    <>
      <PageHeader
        title={i.fullName}
        back={back}
        avatar={{ name: i.fullName }}
        meta={
          <>
            <span className="tabular">{i.id}</span>
            {i.country && <span>{countryName(i.country)}</span>}
            <span>Joined {formatDate(i.joinedAt)}</span>
            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
            <StatusBadge tone={kyc.tone}>{`Identity: ${kyc.label}`}</StatusBadge>
          </>
        }
      />
      <StatGrid className="mt-6">
        <StatTile label="Wallet" value={formatCents(i.wallet.totalCents)} hint={`${formatCents(i.wallet.availableCents)} free to use`} icon="wallet" tone="green" href={`/investors/${encodeURIComponent(i.id)}/wallet`} />
        <StatTile label="Invested now" value={formatCents(i.portfolio.investedNowCents)} hint={`Worth ${formatCents(i.portfolio.currentValueCents)} today`} icon="chart" href={`/investors/${encodeURIComponent(i.id)}/investments`} />
        <StatTile label="All-time profit" value={formatCents(i.portfolio.allTimeProfitCents)} hint={`${i.counts.investments.toLocaleString("en")} investments in all`} icon="sparkle" tone={i.portfolio.allTimeProfitCents < 0 ? "danger" : "navy"} />
        <StatTile label="Money moved" value={i.counts.deposits + i.counts.withdrawals} hint={`${i.counts.deposits} deposits · ${i.counts.withdrawals} withdrawals`} icon="coins" href={`/investors/${encodeURIComponent(i.id)}/wallet`} />
      </StatGrid>
      <div className="mt-6 flex flex-col gap-4">
        {i.flags.map((f) => (
          <p key={f.code} role="alert" className="rounded-2xl border border-danger-700/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700">
            {f.message}
          </p>
        ))}
        {i.frozen && (
          <Notice tone="caution">
            On hold since <LocalTime iso={i.frozen.at} />
            {i.frozen.by ? ` by ${i.frozen.by.name}` : ""}: &ldquo;{i.frozen.reason}&rdquo; They can sign in and look, but not invest, deposit or withdraw.
          </Notice>
        )}
        {i.status === "closed" && <Notice tone="info">This account is closed. Its records are kept.</Notice>}
        <InvestorActions investor={i} allowed={{ edit: can(user, "investor.edit"), freeze: can(user, "investor.freeze"), actAs: can(user, "investor.act_as") }} />
        {showsTestControls(user) && i.status !== "closed" && <TestControls target={{ kind: "investor", id: i.id }} state={{ kycApproved: i.kycStatus === "approved" }} />}
      </div>
    </>
  );
}
