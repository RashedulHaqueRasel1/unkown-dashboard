import type { Metadata } from "next";
import { ConsolePage, PageTitle } from "@/components/shell/ConsoleShell";
import { SignedIn } from "@/components/shell/SignedIn";
import { EmptyState } from "@/components/ui";
import type { StaffUser } from "@/types/auth";

export const metadata: Metadata = { title: "Dashboard" };

/**
 * The first screen after sign-in, for both roles. Its figures (plan, section
 * 6: "Waiting for you", "Needs attention", the company's "To do") come with
 * the dashboard endpoints in a later step; until then it shows no numbers
 * rather than made-up ones.
 */
export default function DashboardPage() {
  return <SignedIn>{(user) => <Dashboard user={user} />}</SignedIn>;
}

function Dashboard({ user }: { user: StaffUser }) {
  const firstName = user.name.split(" ")[0];
  return (
    <ConsolePage>
      <PageTitle>Dashboard</PageTitle>
      <p className="mt-1 text-[15px] text-ink-500">
        Signed in as {firstName}
        {user.kind === "company_user" && user.company ? ` for ${user.company.name}` : ""}.
      </p>
      <div className="mt-8 rounded-2xl border border-ink-900/10">
        <EmptyState icon="inbox" title="Nothing to show yet">
          {user.kind === "admin"
            ? "Work waiting for you and the platform's figures will appear here."
            : "Your products, sales data and questions waiting for an answer will appear here."}
        </EmptyState>
      </div>
    </ConsolePage>
  );
}
