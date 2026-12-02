import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EmergencySwitches } from "@/components/settings/EmergencySwitches";
import { NetworkSettings } from "@/components/settings/NetworkSettings";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { EmptyState, ErrorState } from "@/components/ui";
import { getEmergency, getNetworks } from "@/lib/api/settings-data";
import { can } from "@/lib/permissions";
import type { StaffUser } from "@/types/auth";

export const metadata: Metadata = { title: "Settings" };

/**
 * Platform settings. The emergency switches come first (flow F7, step 3),
 * then coins and networks (F16, step 6); fees and rules join in step 8.
 * Each section shows only with its permission.
 */
export default function SettingsPage() {
  return <SignedIn area="admin">{({ user }) => <Settings user={user} />}</SignedIn>;
}

async function Settings({ user }: { user: StaffUser }) {
  const emergencyAllowed = can(user, "emergency.switch");
  const networksAllowed = can(user, "settings.networks");
  if (!emergencyAllowed && !networksAllowed) notFound();
  const [emergency, networks] = await Promise.all([emergencyAllowed ? getEmergency() : null, networksAllowed ? getNetworks() : null]);

  return (
    <ConsolePage>
      <PageHeader title="Settings" meta="Changes here affect every investor at once. Each one goes in the audit log." />
      <div className="mt-6 flex flex-col gap-10">
        {emergency && (emergency.ok ? <EmergencySwitches current={emergency.data} /> : <ErrorState title="The emergency switches didn't load" message={emergency.error.message} />)}
        {networks && (
          <section aria-labelledby="networks-heading" className="flex flex-col gap-4">
            <div>
              <h2 id="networks-heading" className="text-lg font-semibold">
                Coins and networks
              </h2>
              <p className="mt-1 text-sm text-ink-500">Which coins investors can deposit and withdraw on each network. Pausing one asks for your code.</p>
            </div>
            {!networks.ok ? (
              <ErrorState title="Coins and networks didn't load" message={networks.error.message} />
            ) : networks.data.length ? (
              <NetworkSettings settings={networks.data} />
            ) : (
              <EmptyState icon="coins" title="No coins set up">
                Coins and networks show here once the backend lists them.
              </EmptyState>
            )}
          </section>
        )}
      </div>
    </ConsolePage>
  );
}
