import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActivityList } from "@/components/investors/ActivityList";
import { DeviceList } from "@/components/investors/DeviceList";
import { InvestmentTable, NoInvestments } from "@/components/investments/InvestmentTable";
import { TestControls } from "@/components/investments/TestControls";
import { InvestorActions } from "@/components/investors/InvestorActions";
import { KycPanel } from "@/components/investors/KycPanel";
import { NotesList } from "@/components/investors/NotesList";
import { WalletTab } from "@/components/investors/WalletTab";
import { InvestorMoney } from "@/components/money/InvestorMoney";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ButtonLink, EmptyState, ErrorState, Facts, LocalTime, Notice, Panel, StatusBadge } from "@/components/ui";
import { getInvestorInvestments } from "@/lib/api/investment-data";
import { getActAsSessions, getDevices, getInvestor, getInvestorActivity, getKycReview, getNotes, getRejectReasons } from "@/lib/api/investor-data";
import { getInvestorDeposits, getInvestorWithdrawals } from "@/lib/api/money-data";
import { investorStatus, kycStatus } from "@/lib/investors/labels";
import { can, showsTestControls } from "@/lib/permissions";
import { requestTime } from "@/lib/utils/clock";
import { cn } from "@/lib/utils/cn";
import { countryName, formatDate } from "@/lib/utils/format";
import type { StaffUser } from "@/types/auth";
import type { InvestorAdmin } from "@/types/investors";

export const metadata: Metadata = { title: "Investor" };

const TABS = [
  { key: "profile", label: "Profile" },
  { key: "kyc", label: "Identity check" },
  { key: "wallet", label: "Wallet" },
  { key: "investments", label: "Investments" },
  { key: "devices", label: "Devices" },
  { key: "notes", label: "Notes" },
  { key: "activity", label: "Activity" },
] as const;
type Tab = (typeof TABS)[number]["key"];

/** How many deposits and withdrawals the Wallet tab lists. */
const MONEY_ROWS = 10;
/** How many investments the Investments tab lists before "See all". */
const INVESTMENT_ROWS = 25;

const tabOf = (value: unknown): Tab => TABS.find((t) => t.key === value)?.key ?? "profile";

/**
 * One investor for the admin (plan, "Investor page"; flows F11, F15, F15a).
 * Opening it shows phone, email and address in full, so the API audits it.
 */
export default function InvestorPage({ params, searchParams }: PageProps<"/investors/[id]">) {
  return <SignedIn area="admin" permission="investor.read">{({ user }) => <Investor user={user} params={params} searchParams={searchParams} />}</SignedIn>;
}

async function Investor({ user, params, searchParams }: { user: StaffUser; params: PageProps<"/investors/[id]">["params"]; searchParams: PageProps<"/investors/[id]">["searchParams"] }) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const tab = tabOf(query.tab);
  const back = { href: "/investors", label: "Investors" };
  const res = await getInvestor(id);
  if (!res.ok && res.status === 404) notFound();
  if (!res.ok) {
    return (
      <ConsolePage>
        <PageHeader title="Investor" back={back} />
        <ErrorState title="This investor didn't load" message={res.error.message} />
      </ConsolePage>
    );
  }

  const i = res.data;
  const status = investorStatus(i.status);
  const kyc = kycStatus(i.kycStatus);
  const tabHref = (t: Tab) => `/investors/${encodeURIComponent(i.id)}${t === "profile" ? "" : `?tab=${t}`}`;

  return (
    <ConsolePage>
      <PageHeader
        title={i.fullName}
        back={back}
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

      <div className="mt-6 flex flex-col gap-4">
        {/* The Identity check tab shows the same warnings next to the photos. */}
        {tab !== "kyc" &&
          i.flags.map((f) => (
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

      <nav aria-label="Investor sections" className="mt-6 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-ink-900/10">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={tabHref(t.key)}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex min-h-11 items-center border-b-2 px-4 text-sm font-medium whitespace-nowrap",
              tab === t.key ? "border-pine-900 text-ink-900" : "border-transparent text-ink-500 hover:text-ink-900",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      <div className="mt-6">
        {tab === "profile" ? (
          <ProfileTab investor={i} />
        ) : tab === "kyc" ? (
          <KycTab investor={i} canDecide={can(user, "kyc.review")} />
        ) : tab === "wallet" ? (
          <WalletMoneyTab investor={i} user={user} />
        ) : tab === "investments" ? (
          <InvestmentsTab investor={i} canSee={can(user, "investment.read")} />
        ) : tab === "devices" ? (
          <DevicesTab investor={i} canSignOut={can(user, "investor.edit") && i.status !== "closed"} />
        ) : tab === "notes" ? (
          <NotesTab investor={i} canWrite={can(user, "investor.edit")} />
        ) : (
          <ActivityTab investor={i} cursor={typeof query.cursor === "string" ? query.cursor : null} />
        )}
      </div>
    </ConsolePage>
  );
}

function ProfileTab({ investor: i }: { investor: InvestorAdmin }) {
  const address = i.address ? [i.address.line1, i.address.line2, i.address.city, i.address.postcode, countryName(i.address.country)].filter(Boolean).join(", ") : null;
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Panel title="Details">
        <Facts
          items={[
            { label: "Phone", value: <span className="tabular">{i.phone ?? "—"}</span> },
            { label: "Email", value: i.email ?? "—" },
            { label: "Username", value: i.username ?? "—" },
            { label: "Country", value: i.country ? countryName(i.country) : "—" },
            { label: "Date of birth", value: i.dateOfBirth ? formatDate(`${i.dateOfBirth}T12:00:00Z`) : "—" },
            { label: "Address", value: address ?? "—" },
            { label: "Two-step sign-in", value: i.twoFactorEnabled ? "On" : "Off" },
            { label: "Last seen", value: i.lastSeenAt ? <LocalTime iso={i.lastSeenAt} /> : "Never" },
          ]}
        />
      </Panel>
      <Panel title="On Vestora">
        <Facts
          items={[
            { label: "Investments", value: <span className="tabular">{i.counts.investments}</span> },
            { label: "Deposits", value: <span className="tabular">{i.counts.deposits}</span> },
            { label: "Withdrawals", value: <span className="tabular">{i.counts.withdrawals}</span> },
            { label: "Admins acting as them", value: <span className="tabular">{i.counts.openActAsSessions}</span> },
          ]}
        />
      </Panel>
    </div>
  );
}

async function KycTab({ investor, canDecide }: { investor: InvestorAdmin; canDecide: boolean }) {
  if (investor.kycStatus === "not_started") {
    return (
      <EmptyState icon="fingerprint" title="No identity check yet">
        {investor.fullName} hasn&apos;t sent their documents. They need to before they can invest.
      </EmptyState>
    );
  }
  const [review, reasons] = await Promise.all([getKycReview(investor.id), getRejectReasons()]);
  if (!review.ok) return <ErrorState title="The identity check didn't load" message={review.error.message} />;
  return (
    <div className="flex flex-col gap-4">
      {!reasons.ok && <Notice tone="caution">The list of reject reasons didn&apos;t load. You can still write your own.</Notice>}
      <KycPanel investorId={investor.id} name={investor.fullName} review={review.data} reasons={reasons.ok ? reasons.data : []} canDecide={canDecide} />
    </div>
  );
}

/** The balance and Adjust balance, then the investor's deposits and withdrawals for the admins who can see them. */
async function WalletMoneyTab({ investor, user }: { investor: InvestorAdmin; user: StaffUser }) {
  const [deposits, withdrawals] = await Promise.all([
    can(user, "deposit.manage") ? getInvestorDeposits(investor.id, MONEY_ROWS) : null,
    can(user, "withdrawal.approve") ? getInvestorWithdrawals(investor.id, MONEY_ROWS) : null,
  ]);
  return (
    <div className="flex flex-col gap-6">
      <WalletTab investor={investor} canAdjust={can(user, "investor.adjust_balance")} />
      <InvestorMoney deposits={deposits} withdrawals={withdrawals} />
    </div>
  );
}

/** The investor's investments (A97 by investor), newest first, each opening its page. */
async function InvestmentsTab({ investor, canSee }: { investor: InvestorAdmin; canSee: boolean }) {
  if (!canSee) return <EmptyState icon="briefcase" title="Not for your role">Investments need the investments permission.</EmptyState>;
  const res = await getInvestorInvestments(investor.id, INVESTMENT_ROWS);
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
          <ButtonLink href={`/investments?investorId=${encodeURIComponent(investor.id)}`}>See all their investments</ButtonLink>
        </div>
      )}
    </div>
  );
}

async function DevicesTab({ investor, canSignOut }: { investor: InvestorAdmin; canSignOut: boolean }) {
  const [devices, sessions, now] = await Promise.all([getDevices(investor.id), getActAsSessions(investor.id), requestTime()]);
  if (!devices.ok) return <ErrorState title="Devices didn't load" message={devices.error.message} />;
  return <DeviceList investorId={investor.id} devices={devices.data} sessions={sessions.ok ? sessions.data : null} canSignOut={canSignOut} now={now} />;
}

async function NotesTab({ investor, canWrite }: { investor: InvestorAdmin; canWrite: boolean }) {
  const notes = await getNotes(investor.id);
  if (!notes.ok) return <ErrorState title="Notes didn't load" message={notes.error.message} />;
  return <NotesList investorId={investor.id} notes={notes.data} canWrite={canWrite} />;
}

async function ActivityTab({ investor, cursor }: { investor: InvestorAdmin; cursor: string | null }) {
  const res = await getInvestorActivity(investor.id, cursor);
  if (!res.ok) return <ErrorState title="Activity didn't load" message={res.error.message} />;
  return (
    <div className="flex flex-col gap-4">
      <ActivityList entries={res.data.data} />
      {res.data.nextCursor && (
        <div>
          <ButtonLink href={`/investors/${encodeURIComponent(investor.id)}?tab=activity&cursor=${encodeURIComponent(res.data.nextCursor)}`}>Older</ButtonLink>
        </div>
      )}
    </div>
  );
}
