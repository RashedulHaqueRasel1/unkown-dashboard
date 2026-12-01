import type { ReactNode } from "react";
import { DataTable, EmptyState, LocalTime, StatusBadge, type Column } from "@/components/ui";
import { memberStatus } from "@/lib/companies/labels";
import type { TeamMember } from "@/types/companies";

/** A company's team: name, role, status and last sign-in (plan, section 6, "Team"). */
export function TeamTable({ members, actions }: { members: TeamMember[]; actions?: (member: TeamMember) => ReactNode }) {
  const columns: Column<TeamMember>[] = [
    { key: "name", header: "Name", cell: (m) => m.name },
    { key: "email", header: "Email", cell: (m) => <span className="break-all">{m.email}</span> },
    { key: "role", header: "Role", cell: (m) => (m.role === "owner" ? "Owner" : "Member") },
    { key: "status", header: "Status", cell: (m) => <StatusBadge tone={memberStatus[m.status].tone}>{memberStatus[m.status].label}</StatusBadge> },
    { key: "signin", header: "Last signed in", cell: (m) => (m.lastSignInAt ? <LocalTime iso={m.lastSignInAt} /> : "Not yet"), hideOnPhone: true },
    ...(actions ? [{ key: "actions", header: "Actions", cell: actions }] : []),
  ];

  return (
    <DataTable
      caption="Team members"
      columns={columns}
      rows={members}
      rowKey={(m) => m.userId}
      empty={<EmptyState icon="users" title="Nobody on the team yet">The owner shows here once invited.</EmptyState>}
    />
  );
}
