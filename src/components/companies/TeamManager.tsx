"use client";

import { useTeam } from "@/hooks/company/useTeam";
import { Button, Dialog, Field, FormError, Select, TextInput, errorProps } from "@/components/ui";
import type { TeamMember, TeamRole } from "@/types/companies";
import { TeamTable } from "./TeamTable";

/**
 * The team (flow F4): invite people as owner or member, change roles, remove
 * people. A company always keeps at least one owner, and nobody can remove
 * themself; the API says so, and the message shows here.
 */
export function TeamManager({ members, selfId, readOnly }: { members: TeamMember[]; selfId: string | null; readOnly: boolean }) {
  const team = useTeam();
  const { invite } = team;

  return (
    <div className="flex flex-col gap-4">
      {!readOnly && (
        <div className="flex justify-end">
          <Button tone="primary" onClick={invite.open}>
            Invite someone
          </Button>
        </div>
      )}
      {team.error && <FormError>{team.error}</FormError>}

      <TeamTable
        members={members}
        actions={
          readOnly
            ? undefined
            : (m) =>
                m.userId === selfId ? (
                  <span className="text-ink-500">You</span>
                ) : (
                  <span className="flex flex-wrap items-center gap-2">
                    <label className="sr-only" htmlFor={`role-${m.userId}`}>
                      Role for {m.name}
                    </label>
                    <Select
                      id={`role-${m.userId}`}
                      value={m.role}
                      disabled={team.changingRole}
                      onChange={(e) => void team.changeRole(m, e.target.value as TeamRole)}
                      className="h-10 w-32 text-sm"
                    >
                      <option value="member">Member</option>
                      <option value="owner">Owner</option>
                    </Select>
                    <Button tone="quiet" onClick={() => team.askToRemove(m)}>
                      Remove
                    </Button>
                  </span>
                )
        }
      />

      <Dialog
        open={invite.isOpen}
        onClose={invite.close}
        title="Invite someone to the team"
        error={invite.error}
        onSubmit={invite.submit}
        actions={
          <>
            <Button onClick={invite.close}>Cancel</Button>
            <Button type="submit" tone="primary" busy={invite.pending} busyLabel="Sending…">
              Send invite
            </Button>
          </>
        }
      >
        <p className="text-sm">They get an email to set a password and two-step sign-in. The invite lasts 7 days. One person can be on one company&apos;s team only.</p>
        <Field id="invite-name" label="Name" error={invite.fieldErrors.name}>
          <TextInput id="invite-name" value={invite.values.name} onChange={(e) => invite.setValue("name", e.target.value)} {...errorProps("invite-name", invite.fieldErrors.name)} />
        </Field>
        <Field id="invite-email" label="Email address" error={invite.fieldErrors.email}>
          <TextInput id="invite-email" type="email" value={invite.values.email} onChange={(e) => invite.setValue("email", e.target.value)} {...errorProps("invite-email", invite.fieldErrors.email)} />
        </Field>
        <Field id="invite-role" label="Role" hint="Owners can edit the profile, manage the team and ask to publish. Members add products, sales data and answers." error={invite.fieldErrors.role}>
          <Select id="invite-role" value={invite.values.role} onChange={(e) => invite.setValue("role", e.target.value as TeamRole)}>
            <option value="member">Member</option>
            <option value="owner">Owner</option>
          </Select>
        </Field>
      </Dialog>

      <Dialog
        open={team.confirmOpen}
        onClose={team.cancelRemove}
        title={`Remove ${team.removingMember?.name ?? "this person"}?`}
        actions={
          <>
            <Button onClick={team.cancelRemove}>Keep them</Button>
            <Button tone="danger" busy={team.removing} busyLabel="Removing…" onClick={() => void team.remove()}>
              Remove from team
            </Button>
          </>
        }
      >
        <p className="text-sm">They are signed out now and can&apos;t sign in again. What they added stays.</p>
      </Dialog>
    </div>
  );
}
