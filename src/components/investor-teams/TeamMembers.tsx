"use client";

import { Button, DataTable, Dialog, EmptyState, Field, Notice, RowLead, Select, StatusBadge, TextArea, errorProps, type Column } from "@/components/ui";
import { useTeamMembers } from "@/hooks/investor-teams/useInvestorTeam";
import { handle, memberChanges, roleBadge } from "@/lib/investor-teams/labels";
import { investorStatus } from "@/lib/investors/labels";
import { formatCents, formatDate } from "@/lib/utils/format";
import type { MemberChange, TeamMemberAdmin } from "@/types/investor-teams";

/** Who is in the team, what they have invested, and what an admin can change about them. A row opens the investor. */
export function TeamMembers({ teamId, members, canEdit }: { teamId: string; members: TeamMemberAdmin[]; canEdit: boolean }) {
  const t = useTeamMembers(teamId);
  const choices = t.member ? memberChanges(t.member) : [];
  const chosen = choices.find((c) => c.value === t.values.change);

  const columns: Column<TeamMemberAdmin>[] = [
    { key: "name", header: "Member", cell: (m) => <RowLead title={m.fullName} subtitle={handle(m)} /> },
    {
      key: "role",
      header: "Role",
      cell: (m) => (
        <span className="flex flex-wrap gap-1.5">
          <StatusBadge tone={roleBadge(m.role).tone}>{roleBadge(m.role).label}</StatusBadge>
          {m.status !== "active" && <StatusBadge tone={investorStatus(m.status).tone}>{investorStatus(m.status).label}</StatusBadge>}
        </span>
      ),
    },
    {
      key: "now",
      header: "Invested now",
      numeric: true,
      cell: (m) => (
        <span className="flex flex-col">
          <span className="font-semibold text-ink-900">{formatCents(m.investedNowCents)}</span>
          {m.runningCount > 0 && <span className="text-[13px] text-ink-500">{m.runningCount} running</span>}
        </span>
      ),
    },
    { key: "total", header: "Invested in all", numeric: true, cell: (m) => formatCents(m.investedTotalCents), hideOnPhone: true },
    { key: "joined", header: "Joined", cell: (m) => formatDate(m.joinedAt) },
    { key: "seen", header: "Last seen", cell: (m) => (m.lastSeenAt ? formatDate(m.lastSeenAt) : "Never"), hideOnPhone: true },
    ...(canEdit
      ? [
          {
            key: "manage",
            header: "",
            className: "w-px",
            cell: (m: TeamMemberAdmin) => (
              <Button className="relative z-10 min-h-9 px-3" onClick={() => t.manage(m)} aria-label={`Manage ${handle(m)}`}>
                Manage
              </Button>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-3">
      {t.notice && <Notice tone="success">{t.notice}</Notice>}
      <DataTable
        caption="Team members"
        columns={columns}
        rows={members}
        rowKey={(m) => m.id}
        href={(m) => `/investors/${encodeURIComponent(m.id)}`}
        empty={<EmptyState icon="users" title="Nobody is in this team">Everyone left when it closed.</EmptyState>}
      />

      <Dialog
        open={t.isOpen}
        onClose={t.close}
        title={t.member ? `Manage ${handle(t.member)}` : "Manage member"}
        error={t.error}
        onSubmit={t.submit}
        actions={
          <>
            <Button onClick={t.close}>Cancel</Button>
            <Button type="submit" tone={t.values.change === "remove" ? "danger" : "primary"} busy={t.pending} busyLabel="Saving…">
              {t.values.change === "remove" ? "Remove member" : "Save change"}
            </Button>
          </>
        }
      >
        <Field id="member-change" label="What to do" hint={chosen?.effect} error={t.fieldErrors.change}>
          <Select id="member-change" value={t.values.change} onChange={(e) => t.setValue("change", e.target.value as MemberChange | "")} {...errorProps("member-change", t.fieldErrors.change)}>
            <option value="">Choose one</option>
            {choices.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field id="member-reason" label="Reason" hint="Goes in the audit log. The member doesn't see it." error={t.fieldErrors.reason}>
          <TextArea id="member-reason" rows={3} value={t.values.reason} onChange={(e) => t.setValue("reason", e.target.value)} {...errorProps("member-reason", t.fieldErrors.reason)} />
        </Field>
      </Dialog>
    </div>
  );
}
