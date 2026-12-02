import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EmergencySwitches } from "@/components/settings/EmergencySwitches";
import { FeeSettings } from "@/components/settings/FeeSettings";
import { NetworkSettings } from "@/components/settings/NetworkSettings";
import { RuleSettings } from "@/components/settings/RuleSettings";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { EmptyState, ErrorState } from "@/components/ui";
import { getEmergency, getFees, getNetworks, getRules } from "@/lib/api/settings-data";
import { can } from "@/lib/permissions";
import { requestTime } from "@/lib/utils/clock";
import type { StaffUser } from "@/types/auth";

export const metadata: Metadata = { title: "Settings" };

/**
 * Platform settings (flow F16): the emergency switches first (F7), then
 * fees, rules, and coins and networks. Each section shows only with its
 * permission.
 */
export default function SettingsPage() {
  return <SignedIn area="admin">{({ user }) => <Settings user={user} />}</SignedIn>;
}

async function Settings({ user }: { user: StaffUser }) {
  const emergencyAllowed = can(user, "emergency.switch");
  const networksAllowed = can(user, "settings.networks");
  const feesAllowed = can(user, "settings.fees");
  const rulesAllowed = can(user, "settings.rules");
  if (!emergencyAllowed && !networksAllowed && !feesAllowed && !rulesAllowed) notFound();
  const [emergency, fees, rules, networks, now] = await Promise.all([
    emergencyAllowed ? getEmergency() : null,
    feesAllowed ? getFees() : null,
    rulesAllowed ? getRules() : null,
    networksAllowed ? getNetworks() : null,
    requestTime(),
  ]);

  return (
    <ConsolePage>
      <PageHeader title="Settings" meta="Changes here affect every investor at once. Each one goes in the audit log." />
      <div className="mt-6 flex flex-col gap-10">
        {emergency && (emergency.ok ? <EmergencySwitches current={emergency.data} /> : <ErrorState title="The emergency switches didn't load" message={emergency.error.message} />)}
        {fees && (fees.ok ? <FeeSettings settings={fees.data} now={now} /> : <ErrorState title="The fees didn't load" message={fees.error.message} />)}
        {rules && (rules.ok ? <RuleSettings current={rules.data} /> : <ErrorState title="The rules didn't load" message={rules.error.message} />)}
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
