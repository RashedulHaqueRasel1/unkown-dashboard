"use client";

import { CodeStepFields } from "@/components/shared/StepUpParts";
import { ReasonDialog } from "@/components/investors/ReasonDialog";
import { Button, DataTable, Dialog, EmptyState, Field, LocalTime, Notice, StatusBadge, TextInput, errorProps, type Column } from "@/components/ui";
import { useAdmins } from "@/hooks/admins/useAdmins";
import { memberStatus } from "@/lib/companies/labels";
import type { StaffUser } from "@/types/auth";

/**
 * Admins (A10 to A13): who can run the platform, invite another admin,
 * suspend or let one back in, and reset two-step sign-in for one who lost
 * their authenticator. Each change asks for a fresh code and a reason.
 */
export function AdminList({ admins, selfId, filtered }: { admins: StaffUser[]; selfId: string; filtered: boolean }) {
  const a = useAdmins();
  const { invite, status, reset, target } = a;

  const columns: Column<StaffUser>[] = [
    {
      key: "name",
      header: "Admin",
      cell: (u) => (
        <span className="flex flex-col">
          <span className="font-medium text-ink-900">
            {u.name}
            {u.id === selfId && <span className="ml-2 text-[13px] font-normal text-ink-500">(you)</span>}
          </span>
          <span className="text-[13px] break-all text-ink-500">{u.email}</span>
        </span>
      ),
    },
    { key: "status", header: "Status", cell: (u) => <StatusBadge tone={memberStatus[u.status].tone}>{memberStatus[u.status].label}</StatusBadge> },
    { key: "signin", header: "Last signed in", cell: (u) => (u.lastSignInAt ? <LocalTime iso={u.lastSignInAt} /> : "Not yet"), hideOnPhone: true },
    {
      key: "actions",
      header: "Actions",
      cell: (u) =>
        // Another admin changes your account: suspending or resetting yourself would lock you out mid-session.
        u.id === selfId ? (
          <span className="text-sm text-ink-500">Another admin can change your account</span>
        ) : u.status === "invited" ? (
          <span className="text-sm text-ink-500">Waiting for them to accept</span>
        ) : (
          <span className="flex flex-wrap gap-2">
            <Button tone={u.status === "suspended" ? "secondary" : "quiet"} onClick={() => a.changeStatus(u)} className="min-h-11">
              {u.status === "suspended" ? "Let back in" : "Suspend"}
            </Button>
            {u.status === "active" && (
              <Button tone="quiet" onClick={() => a.resetFor(u)} className="min-h-11">
                Reset two-step sign-in
              </Button>
            )}
          </span>
        ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-500">Every admin can do everything today, so invite only people who run the platform.</p>
        <Button tone="primary" onClick={invite.open}>
          Invite an admin
        </Button>
      </div>
      {a.notice && <Notice tone="success">{a.notice}</Notice>}

      <DataTable
        caption="Admins"
        columns={columns}
        rows={admins}
        rowKey={(u) => u.id}
        empty={
          <EmptyState icon="shield" title={filtered ? "No admins with this status" : "No admins yet"}>
            {filtered ? "Try another status." : "Invite the first admin with the button above."}
          </EmptyState>
        }
      />

      <Dialog
        open={invite.isOpen}
        onClose={invite.close}
        title="Invite an admin"
        error={invite.error}
        onSubmit={(e) => void invite.submit(e)}
        actions={
          <>
            <Button onClick={invite.askingCode ? invite.back : invite.close}>{invite.askingCode ? "Back" : "Cancel"}</Button>
            <Button type="submit" tone="primary" busy={invite.pending} busyLabel={invite.askingCode ? "Checking…" : "Sending…"}>
              {invite.askingCode ? "Confirm and send" : "Send invite"}
            </Button>
          </>
        }
      >
        {invite.askingCode ? (
          <CodeStepFields id="admin-invite-code" form={invite} />
        ) : (
          <>
            <p className="text-sm">They get an email to set a password and two-step sign-in. The invite lasts 7 days. Admins can do everything, including moving money.</p>
            <Field id="admin-invite-name" label="Name" error={invite.fieldErrors.name}>
              <TextInput
                id="admin-invite-name"
                autoComplete="off"
                value={invite.values.name}
                onChange={(e) => invite.setValue("name", e.target.value)}
                {...errorProps("admin-invite-name", invite.fieldErrors.name)}
              />
            </Field>
            <Field id="admin-invite-email" label="Email address" error={invite.fieldErrors.email}>
              <TextInput
                id="admin-invite-email"
                type="email"
                autoComplete="off"
                value={invite.values.email}
                onChange={(e) => invite.setValue("email", e.target.value)}
                {...errorProps("admin-invite-email", invite.fieldErrors.email)}
              />
            </Field>
          </>
        )}
      </Dialog>

      <ReasonDialog
        id="admin-status"
        form={status}
        title={a.suspending ? `Suspend ${target?.name ?? "this admin"}?` : `Let ${target?.name ?? "this admin"} back in?`}
        confirm={a.suspending ? "Suspend admin" : "Let them back in"}
        busyLabel={a.suspending ? "Suspending…" : "Saving…"}
        tone={a.suspending ? "danger" : "primary"}
      >
        <p className="text-sm">
          {a.suspending
            ? "They are signed out everywhere at once and can't sign in until an admin lets them back in. Their past work stays in the audit log."
            : "They can sign in again with their password and authenticator."}
        </p>
      </ReasonDialog>

      <ReasonDialog id="admin-reset" form={reset.form} title={`Reset ${reset.target ? `${reset.target.name}'s` : "their"} two-step sign-in?`} confirm="Reset two-step sign-in" busyLabel="Resetting…" tone="danger">
        <p className="text-sm">
          They are signed out everywhere. The next time they sign in, they set up a new authenticator. Make sure it is really them asking, on a call or in person.
        </p>
      </ReasonDialog>
    </div>
  );
}
