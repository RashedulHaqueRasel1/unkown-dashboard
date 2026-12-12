import { formatCents } from "@/lib/utils/format";
import type { Overview } from "@/types/overview";

/** Every clock on the platform as one list, soonest first, for the countdown cards. Pure. */

export type EventKind = "closing" | "payout" | "opening" | "slot";

export type UpcomingEvent = {
  key: string;
  kind: EventKind;
  at: string;
  title: string;
  /** "Dhaka Tea Co · Low risk" or "demo_investor · 8h slot". */
  subtitle: string;
  href: string | null;
  /** Share of the round raised, 0 to 100, where it matters. */
  raised: number | null;
  /** The money the event is about: the pool, or the slot's investment. */
  amountCents: number;
};

export const EVENT_TEXT: Record<EventKind, { label: string; verb: string }> = {
  closing: { label: "Funding closes", verb: "Closes in" },
  payout: { label: "Payout day", verb: "Pays in" },
  opening: { label: "Opens", verb: "Opens in" },
  slot: { label: "Slot ends", verb: "Ends in" },
};

const PLAN: Record<string, string> = { low_risk: "Low risk", high_risk: "High risk" };
const planName = (plan: string) => PLAN[plan] ?? plan;
const share = (pool: number, cap: number) => (cap > 0 ? Math.min(100, Math.round((pool / cap) * 100)) : null);

/** The next `limit` events. Ones that passed over a minute ago are left out: the next read drops them anyway. */
export function upcomingEvents(c: Overview["countdowns"], now: number, limit = 8): UpcomingEvent[] {
  const rounds = (kind: Exclude<EventKind, "slot">, rows: Overview["countdowns"]["closing"]): UpcomingEvent[] =>
    rows.flatMap((r) =>
      r.at
        ? [
            {
              key: `${kind}-${r.productId}`,
              kind,
              at: r.at,
              title: r.name,
              subtitle: `${r.companyName} · ${planName(r.plan)}`,
              href: `/products/${r.productId}`,
              raised: kind === "payout" ? null : share(r.poolCents, r.targetCapCents),
              amountCents: r.poolCents,
            },
          ]
        : [],
    );
  const slots: UpcomingEvent[] = c.slots.map((s) => ({
    key: `slot-${s.investmentId}`,
    kind: "slot",
    at: s.at,
    title: s.name,
    subtitle: `${s.username}${s.slotHours ? ` · ${s.slotHours}h slot` : ""} · ${formatCents(s.amountCents)}`,
    href: null,
    raised: null,
    amountCents: s.amountCents,
  }));
  return [...rounds("closing", c.closing), ...rounds("payout", c.payouts), ...rounds("opening", c.opening), ...slots]
    .filter((e) => Date.parse(e.at) > now - 60_000)
    .sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
    .slice(0, limit);
}
