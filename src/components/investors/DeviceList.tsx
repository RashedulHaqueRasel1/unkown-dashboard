"use client";

import { useActAsSessions, useDevices } from "@/hooks/investors/useInvestor";
import { isActiveNow } from "@/lib/investors/form";
import { Button, EmptyState, FormError, LocalTime, Notice, Panel } from "@/components/ui";
import type { ActAsSession, Device } from "@/types/investors";

/**
 * Where the investor is signed in (A73), with "Sign out" for each, and the
 * act-as sessions admins have open as them (A82), which the investor never sees.
 */
export function DeviceList({
  investorId,
  devices,
  sessions,
  canSignOut,
  now,
}: {
  investorId: string;
  devices: Device[];
  sessions: ActAsSession[] | null;
  canSignOut: boolean;
  now: number;
}) {
  const d = useDevices(investorId);
  const s = useActAsSessions();

  return (
    <div className="flex flex-col gap-6">
      <Panel title="Signed in on">
        {d.done && <Notice tone="success">{d.done}</Notice>}
        {d.error && <FormError>{d.error}</FormError>}
        {devices.length ? (
          <ul className="mt-2 divide-y divide-ink-900/10">
            {devices.map((device) => (
              <li key={device.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="flex flex-col">
                  <span className="font-medium text-ink-900">{device.name}</span>
                  <span className="text-sm text-ink-500">
                    {device.location ?? "Place unknown"} ·{" "}
                    {isActiveNow(device.lastActiveAt, now) ? (
                      "Active now"
                    ) : (
                      <>
                        Last used <LocalTime iso={device.lastActiveAt} />
                      </>
                    )}
                  </span>
                </span>
                {canSignOut && (
                  <Button onClick={() => void d.signOut(device.id, device.name)} busy={d.busy === device.id} busyLabel="Signing out…">
                    Sign out
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon="lock" title="Not signed in anywhere">
            The investor has no open sessions.
          </EmptyState>
        )}
      </Panel>

      {sessions && sessions.length > 0 && (
        <Panel title="Admins acting as them now">
          {s.error && <FormError>{s.error}</FormError>}
          <ul className="mt-2 divide-y divide-ink-900/10">
            {sessions.map((session) => (
              <li key={session.sessionId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="text-sm text-ink-700">
                  <span className="font-medium text-ink-900">{session.admin.name}</span> · ends <LocalTime iso={session.endsAt} />
                </span>
                <Button onClick={() => void s.end(session.sessionId)} busy={s.busy === session.sessionId} busyLabel="Ending…">
                  End session
                </Button>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}
