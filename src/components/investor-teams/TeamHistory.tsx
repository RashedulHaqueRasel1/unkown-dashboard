import Link from "next/link";
import { LocalTime, StatusBadge } from "@/components/ui";
import { eventBy, eventText, handle } from "@/lib/investor-teams/labels";
import { investmentStatus } from "@/lib/investments/labels";
import { planLabel } from "@/lib/products/labels";
import { formatCents } from "@/lib/utils/format";
import type { TeamEvent, TeamInvestment } from "@/types/investor-teams";

/** What happened in the team and who did it, newest first. */
export function TeamHistory({ events }: { events: TeamEvent[] }) {
  if (!events.length) return <p className="text-sm text-ink-500">Nothing yet.</p>;
  return (
    <ul className="divide-y divide-mist-200">
      {events.map((e) => {
        const by = eventBy(e);
        return (
          <li key={e.id} className="py-3 text-sm first:pt-0 last:pb-0">
            <p className="text-ink-900">
              <span className="font-medium">{eventText(e)}</span>
              {by && <span className="text-ink-500"> {by}</span>}
            </p>
            <p className="mt-0.5 text-[13px] text-ink-500">
              <LocalTime iso={e.at} />
            </p>
          </li>
        );
      })}
    </ul>
  );
}

/** The members' latest investments. Each opens the investment. */
export function TeamInvestments({ rows }: { rows: TeamInvestment[] }) {
  if (!rows.length) return <p className="text-sm text-ink-500">No member has invested yet.</p>;
  return (
    <ul className="divide-y divide-mist-200">
      {rows.map((i) => (
        <li key={i.id} className="flex items-start justify-between gap-4 py-3 text-sm first:pt-0 last:pb-0">
          <div className="min-w-0">
            <Link href={`/investments/${encodeURIComponent(i.id)}`} className="font-semibold break-words text-ink-900 hover:text-green-700">
              {handle(i.investor)} · {i.productName}
            </Link>
            <p className="mt-0.5 text-[13px] text-ink-500">
              {planLabel(i.plan)} · <LocalTime iso={i.createdAt} />
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            <span className="font-semibold text-ink-900 tabular">{formatCents(i.amountCents)}</span>
            <StatusBadge tone={investmentStatus(i.status).tone}>{investmentStatus(i.status).label}</StatusBadge>
          </div>
        </li>
      ))}
    </ul>
  );
}
