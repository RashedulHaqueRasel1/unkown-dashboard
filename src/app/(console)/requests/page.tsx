import type { Metadata } from "next";
import { RequestList } from "@/components/products/RequestList";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ErrorState } from "@/components/ui";
import { getCompanyRequests } from "@/lib/api/product-data";
import { requestTime } from "@/lib/utils/clock";

export const metadata: Metadata = { title: "Requests" };

/** The company's requests to resume, close, change terms or remove a risk (A45), newest first. */
export default function RequestsPage() {
  return <SignedIn area="company" permission="campaign.request">{({ user }) => <Requests admin={user.kind === "admin"} />}</SignedIn>;
}

async function Requests({ admin }: { admin: boolean }) {
  const [res, now] = await Promise.all([getCompanyRequests(), requestTime()]);
  return (
    <ConsolePage>
      <PageHeader title="Requests" meta="What you asked an admin to change, and what they decided." />
      <div className="mt-6">
        {res.ok ? <RequestList requests={res.data} mode={admin ? "admin" : "company"} showProduct now={now} /> : <ErrorState title="Your requests didn't load" message={res.error.message} />}
      </div>
    </ConsolePage>
  );
}
