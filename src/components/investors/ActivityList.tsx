import { actionLabel } from "@/lib/investors/form";
import { EmptyState, LocalTime } from "@/components/ui";
import type { AuditEntry } from "@/types/audit";

/** What happened to this investor's account and who did it (A14, newest first). */
export function ActivityList({ entries }: { entries: AuditEntry[] }) {
  if (!entries.length) {
    return (
      <EmptyState icon="audit" title="Nothing yet">
        Changes admins make to this account show here.
      </EmptyState>
    );
  }
  return (
    <ul className="divide-y divide-ink-900/10 rounded-2xl border border-ink-900/10 px-5">
      {entries.map((e) => (
        <li key={e.id} className="flex flex-col gap-1 py-3">
          <p className="text-sm text-ink-900">
            <span className="font-medium">{actionLabel(e.action)}</span>
            <span className="text-ink-500">
              {" "}
              by {e.actor.name}
              {e.actor.onBehalfOf && `, acting as ${e.actor.onBehalfOf.name}`}
            </span>
          </p>
          <p className="text-[13px] text-ink-500">
            <LocalTime iso={e.at} />
            {e.device && ` · ${e.device}`}
          </p>
          {e.reason && <p className="text-sm text-ink-700">&ldquo;{e.reason}&rdquo;</p>}
        </li>
      ))}
    </ul>
  );
}
