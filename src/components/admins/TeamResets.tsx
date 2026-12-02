"use client";

import { TeamTable } from "@/components/companies/TeamTable";
import { ReasonDialog } from "@/components/investors/ReasonDialog";
import { Button, Notice } from "@/components/ui";
import { useTwoFactorReset } from "@/hooks/admins/useAdmins";
import type { TeamMember } from "@/types/companies";

/**
 * A company's team on the admin's company page, with "Reset two-step sign-in"
 * (A13) for someone who lost their authenticator (flow F1).
 */
export function TeamResets({ members }: { members: TeamMember[] }) {
  const reset = useTwoFactorReset();
  return (
    <div className="flex flex-col gap-4">
      {reset.notice && <Notice tone="success">{reset.notice}</Notice>}
      <TeamTable
        members={members}
        actions={(m) =>
          m.status === "active" ? (
            <Button tone="quiet" onClick={() => reset.openFor({ id: m.userId, name: m.name, status: m.status })} className="min-h-11">
              Reset two-step sign-in
            </Button>
          ) : (
            <span className="text-sm text-ink-500">—</span>
          )
        }
      />
      <ReasonDialog id="team-reset" form={reset.form} title={`Reset ${reset.target ? `${reset.target.name}'s` : "their"} two-step sign-in?`} confirm="Reset two-step sign-in" busyLabel="Resetting…" tone="danger">
        <p className="text-sm">
          They are signed out everywhere. The next time they sign in, they set up a new authenticator. Make sure it is really them asking, on a call or in person.
        </p>
      </ReasonDialog>
    </div>
  );
}
