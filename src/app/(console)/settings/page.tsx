import type { Metadata } from "next";
import { EmergencySwitches } from "@/components/settings/EmergencySwitches";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ErrorState } from "@/components/ui";
import { getEmergency } from "@/lib/api/settings-data";

export const metadata: Metadata = { title: "Settings" };

/** Platform settings. The emergency switches come first (flow F7, step 3); fees and rules join in step 8. */
export default function SettingsPage() {
  return <SignedIn area="admin" permission="emergency.switch">{() => <Settings />}</SignedIn>;
}

async function Settings() {
  const res = await getEmergency();
  return (
    <ConsolePage>
      <PageHeader title="Settings" meta="Switches that affect every investor. Each change is emailed to every admin." />
      <div className="mt-6">{res.ok ? <EmergencySwitches current={res.data} /> : <ErrorState title="Settings didn't load" message={res.error.message} />}</div>
    </ConsolePage>
  );
}
