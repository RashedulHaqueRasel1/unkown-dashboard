import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { FundingSummary } from "@/components/treasury/FundingSummary";
import { ErrorState } from "@/components/ui";
import { getOwnFunding } from "@/lib/api/treasury-data";
import { isCompanyOwner } from "@/lib/permissions";

export const metadata: Metadata = { title: "Funding" };

/**
 * The company's own funding (flow F19, A124): what it was sent, the
 * investors' profit share it owes, and what is left. Owners only (and an
 * admin acting as the company); companies can't record anything.
 */
export default function FundingPage() {
  return (
    <SignedIn area="company">
      {({ user }) => {
        if (user.kind !== "admin" && !isCompanyOwner(user)) notFound();
        return <Funding />;
      }}
    </SignedIn>
  );
}

async function Funding() {
  const res = await getOwnFunding();
  return (
    <ConsolePage>
      <PageHeader title="Funding" meta="Money sent to you, and the investors' share of profit you pay back." />
      <div className="mt-6">{res.ok ? <FundingSummary funding={res.data} forCompany /> : <ErrorState title="Your funding didn't load" message={res.error.message} />}</div>
    </ConsolePage>
  );
}
