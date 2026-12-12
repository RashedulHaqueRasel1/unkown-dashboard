import type { Metadata } from "next";
import Link from "next/link";
import { CompanyProducts, Stat, Stats, ToDoList } from "@/components/dashboard/Overview";
import { LiveOverview } from "@/components/overview/LiveOverview";
import { ConsolePage, PageTitle } from "@/components/shell/ConsoleShell";
import { SignedIn, type SignedInConsole } from "@/components/shell/SignedIn";
import { EmptyState, ErrorState, Icon, Notice, Panel, StatusBadge } from "@/components/ui";
import { getCompanyProfile, getTeam } from "@/lib/api/company-data";
import { getCompanyDashboard } from "@/lib/api/dashboard-data";
import { getOverview } from "@/lib/api/overview-data";
import { parseRange } from "@/lib/overview/range";
import { seesCompany } from "@/lib/auth/require-staff";
import { setupChecklist } from "@/lib/companies/profile";
import { can, isCompanyOwner } from "@/lib/permissions";
import { cn } from "@/lib/utils/cn";
import { requestTime } from "@/lib/utils/clock";
import { formatCents, formatNumber } from "@/lib/utils/format";
import type { StaffUser } from "@/types/auth";

export const metadata: Metadata = { title: "Dashboard" };

/**
 * The first screen after sign-in, for both roles (plan section 6). An admin
 * sees what waits for them, the platform's figures, what needs attention and
 * the live campaigns (A112). A company sees its "To do", its totals and its
 * products (A114); a new company's owner also sees the first steps (flow F3).
 */
export default function DashboardPage({ searchParams }: PageProps<"/">) {
  return (
    <SignedIn>{(c) => (seesCompany(c.user, c.actingAs) ? <CompanyDashboard console={c} /> : <AdminDashboard user={c.user} searchParams={searchParams} />)}</SignedIn>
  );
}

const firstName = (name: string) => name.split(" ")[0];

/**
 * The live Overview (admin docs, "Overview"): the first answer is read here so
 * the screen opens with figures; after that it stays live in the browser.
 */
async function AdminDashboard({ user, searchParams }: { user: StaffUser; searchParams: PageProps<"/">["searchParams"] }) {
  if (!can(user, "dashboard.read")) {
    return (
      <ConsolePage>
        <PageTitle>Dashboard</PageTitle>
        <p className="mt-1 text-[15px] text-ink-500">Signed in as {firstName(user.name)}.</p>
        <div className="mt-8 card">
          <EmptyState icon="inbox" title="Nothing to show here">
            Open a screen from the menu.
          </EmptyState>
        </div>
      </ConsolePage>
    );
  }

  const range = parseRange((await searchParams).range);
  const [res, now] = await Promise.all([getOverview(range), requestTime()]);
  return (
    <ConsolePage>
      <PageTitle>Welcome back, {firstName(user.name)}</PageTitle>
      <p className="mt-1 text-[15px] text-ink-500">Everything on the platform, live. Times are in Bangladesh time, and &ldquo;today&rdquo; starts at midnight there.</p>
      {res.ok ? (
        <div className="mt-6">
          <LiveOverview initial={res.data} initialRange={range} start={now} canRecordExpense={can(user, "treasury.manage")} />
        </div>
      ) : (
        <ErrorState className="mt-6" title="The overview didn't load" message={res.error.message} />
      )}
    </ConsolePage>
  );
}

async function CompanyDashboard({ console: { user, actingAs } }: { console: SignedInConsole }) {
  const showSetup = isCompanyOwner(user) || actingAs !== null;
  const [res, profile, team] = await Promise.all([getCompanyDashboard(), showSetup ? getCompanyProfile() : null, showSetup ? getTeam() : null]);
  const companyName = actingAs?.name ?? user.company?.name ?? "your company";

  return (
    <ConsolePage>
      <PageTitle>Dashboard</PageTitle>
      <p className="mt-1 text-[15px] text-ink-500">
        {actingAs ? `Viewing as ${companyName}.` : `Signed in as ${firstName(user.name)} for ${companyName}.`}
      </p>

      {profile && !profile.ok && (
        <div className="mt-6">
          <Notice tone="caution">Your first steps didn&apos;t load: {profile.error.message}</Notice>
        </div>
      )}
      {profile?.ok && team?.ok && <SetupSteps steps={setupChecklist(profile.data, team.data.length)} />}

      {res.ok ? (
        <div className="mt-6 flex flex-col gap-6">
          <Stats>
            <Stat label="Raised" value={formatCents(res.data.raisedCents)} hint="In your products' campaigns." icon="chart" accent />
            <Stat label="Investors" value={formatNumber(res.data.investorCount)} icon="users" />
            <Stat label="Paid to investors" value={formatCents(res.data.paidToInvestorsCents)} hint="All time." icon="bank" />
          </Stats>
          <ToDoList data={res.data} />
          <CompanyProducts rows={res.data.products} />
        </div>
      ) : (
        <ErrorState className="mt-6" title="The dashboard didn't load" message={res.error.message} />
      )}
    </ConsolePage>
  );
}

/** "Add your logo · Write about your company · Add a team member · Create your first product", until all are done. */
function SetupSteps({ steps }: { steps: ReturnType<typeof setupChecklist> }) {
  if (steps.every((s) => s.done)) return null;
  const left = steps.filter((s) => !s.done).length;
  return (
    <Panel title="Get your company ready" className="mt-8" actions={<span className="label-caps text-ink-400">{left} left</span>}>
      <ol className="divide-y divide-mist-200">
        {steps.map((step, i) => (
          <li key={step.key}>
            <Link href={step.href} className="group flex min-h-12 items-center gap-4 py-2 text-[15px]">
              <span className="label-caps w-6 shrink-0 text-ink-400">{String(i + 1).padStart(2, "0")}</span>
              <span className={cn("flex-1", step.done ? "text-ink-500" : "text-ink-900 group-hover:text-green-700")}>{step.label}</span>
              {step.done ? <StatusBadge tone="success">Done</StatusBadge> : <Icon name="chevronRight" className="size-4 text-ink-400" />}
            </Link>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
