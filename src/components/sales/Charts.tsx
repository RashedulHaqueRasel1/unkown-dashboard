import { formatUnitValue } from "@/lib/sales/formula";
import { formatCents } from "@/lib/utils/format";
import type { Candle } from "@/types/sales";

/**
 * Small charts for the Sales data tab, drawn as SVG: no chart library, so
 * the route stays light (plan, section 7). Each has a text summary for
 * screen readers; the table under it holds every number.
 */

const W = 720;
const H = 160;
const PAD = 4;

/** Revenue per sales day (the API's UTC day), last 30 days (plan, "Sales data"). */
export function RevenueChart({ days }: { days: { day: string; revenueCents: number }[] }) {
  const max = Math.max(1, ...days.map((d) => d.revenueCents));
  const total = days.reduce((sum, d) => sum + d.revenueCents, 0);
  const gap = 3;
  const bar = (W - gap * (days.length - 1)) / Math.max(1, days.length);
  const first = days[0]?.day;
  const last = days[days.length - 1]?.day;

  return (
    <figure className="flex flex-col gap-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-40 w-full" role="img" aria-label={`Revenue by day, ${days.length} days: ${formatCents(total)} in all.`} preserveAspectRatio="none">
        {days.map((d, i) => {
          const h = d.revenueCents > 0 ? Math.max(2, ((H - PAD) * d.revenueCents) / max) : 0;
          return (
            <rect key={d.day} x={i * (bar + gap)} y={H - h} width={bar} height={h} rx={2} className="fill-green-500">
              <title>{`${d.day}: ${formatCents(d.revenueCents)}`}</title>
            </rect>
          );
        })}
        <line x1={0} x2={W} y1={H - 0.5} y2={H - 0.5} className="stroke-ink-900/15" />
      </svg>
      <figcaption className="flex justify-between text-xs text-ink-500">
        <span>{first}</span>
        <span className="tabular">{formatCents(total)} in {days.length} days</span>
        <span>{last}</span>
      </figcaption>
    </figure>
  );
}

function linePath(candles: Candle[], min: number, max: number): string {
  const span = max - min || 1;
  const step = candles.length > 1 ? W / (candles.length - 1) : 0;
  return candles.map((c, i) => `${i === 0 ? "M" : "L"}${(i * step).toFixed(1)},${(H - PAD - ((c.c - min) / span) * (H - PAD * 2)).toFixed(1)}`).join(" ");
}

/** The unit value's closes over time; with `compare`, a second line (the proposed formula) dashed beside it. */
export function UnitValueChart({ candles, compare, label }: { candles: Candle[]; compare?: Candle[]; label: string }) {
  const all = [...candles, ...(compare ?? [])];
  if (all.length === 0) return <p className="text-sm text-ink-500">No unit values yet.</p>;
  const min = Math.min(...all.map((c) => c.l));
  const max = Math.max(...all.map((c) => c.h));
  const lastOf = (list: Candle[]) => list[list.length - 1];

  return (
    <figure className="flex flex-col gap-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-40 w-full" role="img" aria-label={label} preserveAspectRatio="none">
        <path d={linePath(candles, min, max)} fill="none" strokeWidth={2} vectorEffect="non-scaling-stroke" className="stroke-green-700" />
        {compare && compare.length > 0 && (
          <path d={linePath(compare, min, max)} fill="none" strokeWidth={2} strokeDasharray="6 4" vectorEffect="non-scaling-stroke" className="stroke-caution-700" />
        )}
      </svg>
      <figcaption className="flex flex-wrap justify-between gap-2 text-xs text-ink-500">
        <span className="tabular">
          Low {formatUnitValue(min)} · High {formatUnitValue(max)}
        </span>
        {compare ? (
          <span className="flex gap-4">
            <span>
              <span className="mr-1 inline-block h-0.5 w-4 bg-green-700 align-middle" aria-hidden="true" />
              Now {candles.length ? formatUnitValue(lastOf(candles).c) : "—"}
            </span>
            <span>
              <span className="mr-1 inline-block h-0.5 w-4 border-t-2 border-dashed border-caution-700 align-middle" aria-hidden="true" />
              Proposed {compare.length ? formatUnitValue(lastOf(compare).c) : "—"}
            </span>
          </span>
        ) : (
          <span className="tabular">Latest {formatUnitValue(lastOf(candles).c)}</span>
        )}
      </figcaption>
    </figure>
  );
}
