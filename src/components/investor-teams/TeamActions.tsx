"use client";

import { ReasonDialog } from "@/components/investors/ReasonDialog";
import { Button, Dialog, Field, Notice, Select, TextArea, TextInput, errorProps } from "@/components/ui";
import { useTeamActions } from "@/hooks/investor-teams/useInvestorTeam";
import { VISIBILITIES } from "@/lib/investor-teams/labels";
import type { MemberVisibility, TeamAdmin } from "@/types/investor-teams";

/** The buttons on a team's page and their dialogs. Each says what the team sees before it happens. */
export function TeamActions({ team }: { team: TeamAdmin }) {
  const { notice, edit, invite, logo, close } = useTeamActions(team);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button tone="primary" onClick={edit.open}>
          Edit team
        </Button>
        <Button onClick={invite.open}>Invite an investor</Button>
        {team.logoUrl && <Button onClick={logo.open}>Remove logo</Button>}
        <Button tone="quiet" onClick={close.open}>
          Close team
        </Button>
      </div>
      {notice && <Notice tone="success">{notice}</Notice>}

      <Dialog
        open={edit.isOpen}
        onClose={edit.close}
        title={`Edit ${team.name}`}
        error={edit.error}
        onSubmit={edit.submit}
        actions={
          <>
            <Button onClick={edit.close}>Cancel</Button>
            <Button type="submit" tone="primary" busy={edit.pending} busyLabel="Saving…">
              Save team
            </Button>
          </>
        }
      >
        <Field id="team-name" label="Team name" error={edit.fieldErrors.name}>
          <TextInput id="team-name" value={edit.values.name} maxLength={40} onChange={(e) => edit.setValue("name", e.target.value)} {...errorProps("team-name", edit.fieldErrors.name)} />
        </Field>
        <Field id="team-slug" label="Team username" hint="Changing it breaks the join link the team has shared." error={edit.fieldErrors.slug}>
          <TextInput id="team-slug" value={edit.values.slug} maxLength={30} autoCapitalize="none" onChange={(e) => edit.setValue("slug", e.target.value)} {...errorProps("team-slug", edit.fieldErrors.slug)} />
        </Field>
        <Field id="team-description" label="Description" error={edit.fieldErrors.description}>
          <TextArea id="team-description" rows={3} maxLength={300} value={edit.values.description} onChange={(e) => edit.setValue("description", e.target.value)} {...errorProps("team-description", edit.fieldErrors.description)} />
        </Field>
        <Field id="team-visibility" label="Who sees the member list in the app">
          <Select id="team-visibility" value={edit.values.memberVisibility} onChange={(e) => edit.setValue("memberVisibility", e.target.value as MemberVisibility)}>
            {VISIBILITIES.map((v) => (
              <option key={v.value} value={v.value}>
                {v.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="team-edit-reason" label="Reason" hint="Goes in the audit log." error={edit.fieldErrors.reason}>
          <TextArea id="team-edit-reason" rows={2} value={edit.values.reason} onChange={(e) => edit.setValue("reason", e.target.value)} {...errorProps("team-edit-reason", edit.fieldErrors.reason)} />
        </Field>
      </Dialog>

      <Dialog
        open={invite.isOpen}
        onClose={invite.close}
        title={`Invite an investor to ${team.name}`}
        error={invite.error}
        onSubmit={invite.submit}
        actions={
          <>
            <Button onClick={invite.close}>Cancel</Button>
            <Button type="submit" tone="primary" busy={invite.pending} busyLabel="Inviting…">
              Send invite
            </Button>
          </>
        }
      >
        <p className="text-sm">They get a notification and have 24 hours to accept or decline.</p>
        <Field id="invite-username" label="Username" hint="Exactly as in the app. They can't already be in a team." error={invite.fieldErrors.username}>
          <TextInput id="invite-username" value={invite.values.username} autoCapitalize="none" autoComplete="off" onChange={(e) => invite.setValue("username", e.target.value)} {...errorProps("invite-username", invite.fieldErrors.username)} />
        </Field>
        <Field id="invite-reason" label="Reason" hint="Goes in the audit log." error={invite.fieldErrors.reason}>
          <TextArea id="invite-reason" rows={2} value={invite.values.reason} onChange={(e) => invite.setValue("reason", e.target.value)} {...errorProps("invite-reason", invite.fieldErrors.reason)} />
        </Field>
      </Dialog>

      <ReasonDialog id="team-logo" form={logo} title="Remove the team's logo?" confirm="Remove logo" busyLabel="Removing…" tone="danger">
        <p className="text-sm">The team shows its first letter instead. The leader can upload another.</p>
      </ReasonDialog>

      <ReasonDialog id="team-close" form={close} title={`Close ${team.name}?`} confirm="Close team" busyLabel="Closing…" tone="danger">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>{team.memberCount === 1 ? "Its 1 member leaves" : `All ${team.memberCount} members leave`} the team and are told.</li>
          <li>Their money and investments don&apos;t change.</li>
          <li>A closed team can&apos;t open again, and its username stays taken.</li>
        </ul>
      </ReasonDialog>
    </div>
  );
}
