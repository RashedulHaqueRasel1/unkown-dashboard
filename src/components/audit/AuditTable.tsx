import Link from "next/link";
import type { ReactNode } from "react";
import { DataTable, LocalTime, type Column } from "@/components/ui";
import { actingFor, actorName, changeText, entityHref, whereFrom } from "@/lib/audit/labels";
import type { AuditEntry } from "@/types/audit";

/**
 * Audit entries, newest first (flow F17): when, who and for whom, what they
 * did and what changed, to which thing, why, and from where. Nothing here
 * can be changed or deleted.
 */
export function AuditTable({ entries, portal, empty }: { entries: AuditEntry[]; portal: "admin" | "company"; empty: ReactNode }) {
  const columns: Column<AuditEntry>[] = [
    { key: "when", header: "When", cell: (e) => <LocalTime iso={e.at} /> },
    {
      key: "who",
      header: "Who",
      cell: (e) => (
        <span className="flex flex-col">
          <span className="font-medium text-ink-900">{actorName(e.actor)}</span>
          {actingFor(e.actor) && <span className="text-[13px] text-ink-500">{actingFor(e.actor)}</span>}
        </span>
      ),
    },
    {
      key: "what",
      header: "What",
      cell: (e) => (
        <span className="flex flex-col gap-0.5">
          <code className="font-mono text-[13px] text-ink-900">{e.action}</code>
          {e.changes.map((c, i) => (
            <span key={`${c.field}-${i}`} className="font-mono text-[12px] break-all text-ink-500">
              {changeText(c)}
            </span>
          ))}
        </span>
      ),
    },
    {
      key: "thing",
      header: "Thing",
      cell: (e) => {
        const href = entityHref(e, portal);
        return (
          <span className="flex flex-col">
            {href ? (
              <Link href={href} className="font-medium text-ink-900 underline underline-offset-4">
                {e.entity.label}
              </Link>
            ) : (
              <span className="font-medium text-ink-900">{e.entity.label}</span>
            )}
            <span className="text-[13px] text-ink-500">{e.entity.type}</span>
          </span>
        );
      },
    },
    { key: "why", header: "Reason", cell: (e) => (e.reason ? <span className="text-ink-700">&ldquo;{e.reason}&rdquo;</span> : "—"), hideOnPhone: true },
    { key: "from", header: "From", cell: (e) => <span className="text-[13px] text-ink-500">{whereFrom(e) ?? "—"}</span>, hideOnPhone: true },
  ];
  return <DataTable caption="Audit log" columns={columns} rows={entries} rowKey={(e) => e.id} empty={empty} />;
}
