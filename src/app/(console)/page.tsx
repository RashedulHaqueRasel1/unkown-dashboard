import type { Metadata } from "next";
import Link from "next/link";
import { ConsolePage, PageTitle } from "@/components/shell/ConsoleShell";
import { SignedIn, type SignedInConsole } from "@/components/shell/SignedIn";
import { EmptyState, ErrorState, Icon, Panel, StatusBadge } from "@/components/ui";
import { getCompanyProfile, getTeam } from "@/lib/api/company-data";
import { seesCompany } from "@/lib/auth/require-staff";
import { setupChecklist } from "@/lib/companies/profile";
import { isCompanyOwner } from "@/lib/permissions";
import { cn } from "@/lib/utils/cn";

export const metadata: Metadata = { title: "Dashboard" };

/**
 * The first screen after sign-in, for both roles. The figures (plan, section
 * 6: "Waiting for you", "Needs attention", the company's "To do") come with
 * the dashboard endpoints in a later step; until then it shows no numbers
 * rather than made-up ones. A new company's owner sees the first steps
 * (flow F3).
 */
export default function DashboardPage() {
  return <SignedIn>{(c) => (seesCompany(c.user, c.actingAs) ? <CompanyDashboard console={c} /> : <AdminDashboard name={c.user.name} />)}</SignedIn>;
}

const firstName = (name: string) => name.split(" ")[0];

function AdminDashboard({ name }: { name: string }) {
  return (
    <ConsolePage>
      <PageTitle>Dashboard</PageTitle>
      <p className="mt-1 text-[15px] text-ink-500">Signed in as {firstName(name)}.</p>
      <div className="mt-8 rounded-2xl border border-ink-900/10">
        <EmptyState icon="inbox" title="Nothing to show yet">
          Work waiting for you and the platform&apos;s figures will appear here.
        </EmptyState>
      </div>
    </ConsolePage>
  );
}

async function CompanyDashboard({ console: { user, actingAs } }: { console: SignedInConsole }) {
  const showSetup = isCompanyOwner(user) || actingAs !== null;
  const [profile, team] = showSetup ? await Promise.all([getCompanyProfile(), getTeam()]) : [null, null];
  const companyName = actingAs?.name ?? user.company?.name ?? "your company";

  return (
    <ConsolePage>
      <PageTitle>Dashboard</PageTitle>
      <p className="mt-1 text-[15px] text-ink-500">
        {actingAs ? `Viewing as ${companyName}.` : `Signed in as ${firstName(user.name)} for ${companyName}.`}
      </p>

      {profile && !profile.ok && <ErrorState className="mt-6" title="Your company didn't load" message={profile.error.message} />}
      {profile?.ok && team?.ok && <SetupSteps steps={setupChecklist(profile.data, team.data.length)} />}

      <div className="mt-8 rounded-2xl border border-ink-900/10">
        <EmptyState icon="inbox" title="Nothing to do yet">
          Your products, sales data and questions waiting for an answer will appear here.
        </EmptyState>
      </div>
    </ConsolePage>
  );
}

/** "Add your logo · Write about your company · Add a team member · Create your first product", until all are done. */
function SetupSteps({ steps }: { steps: ReturnType<typeof setupChecklist> }) {
  if (steps.every((s) => s.done)) return null;
  const left = steps.filter((s) => !s.done).length;
  return (
    <Panel title="Get your company ready" className="mt-8" actions={<span className="label-mono text-ink-400">{left} left</span>}>
      <ol className="divide-y divide-ink-900/10">
        {steps.map((step, i) => (
          <li key={step.key}>
            <Link href={step.href} className="group flex min-h-12 items-center gap-4 py-2 text-[15px]">
              <span className="label-mono w-6 shrink-0 text-ink-400">{String(i + 1).padStart(2, "0")}</span>
              <span className={cn("flex-1", step.done ? "text-ink-500" : "text-ink-900 group-hover:underline")}>{step.label}</span>
              {step.done ? <StatusBadge tone="success">Done</StatusBadge> : <Icon name="chevronRight" className="size-4 text-ink-400" />}
            </Link>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
