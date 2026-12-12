import type { Metadata } from "next";
import { DeviceList } from "@/components/investors/DeviceList";
import { RowsSkeleton } from "@/components/investors/InvestorSkeletons";
import { SignedIn } from "@/components/shell/SignedIn";
import { ErrorState } from "@/components/ui";
import { getActAsSessions, getDevices, getInvestor } from "@/lib/api/investor-data";
import { can } from "@/lib/permissions";
import { requestTime } from "@/lib/utils/clock";

export const metadata: Metadata = { title: "Investor · Devices" };

/** Where they're signed in, and admins acting as them. */
export default function InvestorDevicesPage({ params }: PageProps<"/investors/[id]/devices">) {
  return (
    <SignedIn area="admin" permission="investor.read" fallback={<RowsSkeleton rows={4} />}>
      {({ user }) => <Devices params={params} canEdit={can(user, "investor.edit")} />}
    </SignedIn>
  );
}

async function Devices({ params, canEdit }: { params: PageProps<"/investors/[id]/devices">["params"]; canEdit: boolean }) {
  const { id } = await params;
  const [devices, sessions, summary, now] = await Promise.all([getDevices(id), getActAsSessions(id), getInvestor(id), requestTime()]);
  if (!devices.ok) return <ErrorState title="Devices didn't load" message={devices.error.message} />;
  const closed = summary.ok && summary.data.status === "closed";
  return <DeviceList investorId={id} devices={devices.data} sessions={sessions.ok ? sessions.data : null} canSignOut={canEdit && !closed} now={now} />;
}
