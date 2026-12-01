import type { Metadata } from "next";
import { TeamManager } from "@/components/companies/TeamManager";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ErrorState } from "@/components/ui";
import { getTeam } from "@/lib/api/company-data";

export const metadata: Metadata = { title: "Team" };

/** The company's team (flow F4, A30 to A33): owners, and admins acting as the company. */
export default function TeamPage() {
  return (
    <SignedIn area="company" permission="company.team.manage">
      {({ user }) => <Team selfId={user.kind === "company_user" ? user.id : null} suspended={user.company?.status === "suspended"} />}
    </SignedIn>
  );
}

async function Team({ selfId, suspended }: { selfId: string | null; suspended: boolean }) {
  const res = await getTeam();
  return (
    <ConsolePage>
      <PageHeader title="Team" meta="Who can sign in for your company, and what they can do." />
      <div className="mt-6">
        {res.ok ? <TeamManager members={res.data} selfId={selfId} readOnly={suspended} /> : <ErrorState title="Your team didn't load" message={res.error.message} />}
      </div>
    </ConsolePage>
  );
}
