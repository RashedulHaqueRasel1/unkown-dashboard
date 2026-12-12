"use client";

import { useChartHover, useSeriesToggle } from "@/hooks/overview/useChart";
import { arcPath, bucketLabel, compactMoney, linePath, niceMax, slices } from "@/lib/overview/format";
import { cn } from "@/lib/utils/cn";
import { formatCents } from "@/lib/utils/format";
import type { FlowKey, FlowPoint } from "@/types/overview";

/** Money moving over the chosen period: invested, cash in, cash out and payouts, one line each. */

const KEYS = ["invested", "deposits", "withdrawals", "payouts"] as const satisfies readonly FlowKey[];

const SERIES: Record<FlowKey, { label: string; stroke: string; swatch: string }> = {
  invested: { label: "Invested", stroke: "var(--color-navy-700)", swatch: "bg-navy-700" },
  deposits: { label: "Cash in", stroke: "var(--color-green-500)", swatch: "bg-green-500" },
  withdrawals: { label: "Cash out", stroke: "var(--color-caution-700)", swatch: "bg-caution-700" },
  payouts: { label: "Paid to investors", stroke: "var(--color-navy-300)", swatch: "bg-navy-300" },
};

const W = 760;
const H = 260;
const PAD = { left: 58, right: 12, top: 14, bottom: 30 };

export function FlowChart({ series, stepMs, dim }: { series: FlowPoint[]; stepMs: number; dim: boolean }) {
  const hover = useChartHover();
  const lines = useSeriesToggle(KEYS);
  const top = niceMax(series.flatMap((p) => lines.shown.map((k) => p[k])));
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + (series.length > 1 ? (i / (series.length - 1)) * innerW : innerW / 2);
  const y = (v: number) => PAD.top + innerH - (v / top) * innerH;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * top);
  const labelEvery = Math.max(1, Math.ceil(series.length / 6));
  const point = hover.index === null ? null : series[hover.index];
  const empty = series.every((p) => KEYS.every((k) => p[k] === 0));

  return (
    <div className={cn("transition-opacity", dim && "opacity-50")}>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Lines on the chart">
        {KEYS.map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={lines.isShown(k)}
            onClick={() => lines.toggle(k)}
            className={cn(
              "inline-flex min-h-8 items-center gap-2 rounded-full border px-3 text-xs font-semibold transition",
              lines.isShown(k) ? "border-mist-300 bg-white text-ink-700" : "border-dashed border-mist-300 bg-mist-50 text-ink-400 line-through",
            )}
          >
            <span aria-hidden="true" className={cn("size-2.5 rounded-full", SERIES[k].swatch)} />
            {SERIES[k].label}
          </button>
        ))}
      </div>

      <div className="relative mt-3">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Money moving over the period" onMouseLeave={hover.hide}>
          <defs>
            {KEYS.map((k) => (
              <linearGradient key={k} id={`fill-${k}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={SERIES[k].stroke} stopOpacity="0.22" />
                <stop offset="100%" stopColor={SERIES[k].stroke} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--color-mist-200)" strokeDasharray={t === 0 ? undefined : "3 4"} />
              <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" className="fill-ink-400 text-[11px] tabular">
                {compactMoney(t)}
              </text>
            </g>
          ))}
          {series.map((p, i) =>
            i % labelEvery === 0 || i === series.length - 1 ? (
              <text key={p.at} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === series.length - 1 ? "end" : "middle"} className="fill-ink-400 text-[11px]">
                {bucketLabel(p.at, stepMs)}
              </text>
            ) : null,
          )}
          {lines.shown.map((k) => {
            const pts = series.map((p, i) => ({ x: x(i), y: y(p[k]) }));
            const d = linePath(pts);
            if (!d) return null;
            const area = `${d} L${pts[pts.length - 1].x},${y(0)} L${pts[0].x},${y(0)} Z`;
            return (
              <g key={k}>
                {(k === "invested" || k === "deposits") && <path d={area} fill={`url(#fill-${k})`} className="transition-all duration-700" />}
                <path d={d} fill="none" stroke={SERIES[k].stroke} strokeWidth={2.25} strokeLinecap="round" className="transition-all duration-700" />
              </g>
            );
          })}
          {point && (
            <g pointerEvents="none">
              <line x1={x(hover.index!)} x2={x(hover.index!)} y1={PAD.top} y2={PAD.top + innerH} stroke="var(--color-navy-300)" strokeDasharray="3 3" />
              {lines.shown.map((k) => (
                <circle key={k} cx={x(hover.index!)} cy={y(point[k])} r={4} fill="white" stroke={SERIES[k].stroke} strokeWidth={2} />
              ))}
            </g>
          )}
          {series.map((p, i) => {
            const half = series.length > 1 ? innerW / (series.length - 1) / 2 : innerW / 2;
            return <rect key={p.at} x={x(i) - half} y={PAD.top} width={half * 2} height={innerH} fill="transparent" onMouseEnter={() => hover.show(i)} onFocus={() => hover.show(i)} />;
          })}
        </svg>

        {empty && <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-ink-400">No money moved in this period yet.</p>}

        {point && (
          <div
            className="pointer-events-none absolute top-2 z-10 min-w-44 rounded-xl border border-mist-200 bg-white p-3 text-xs shadow-lg"
            style={{ left: `${(x(hover.index!) / W) * 100}%`, transform: hover.index! > series.length / 2 ? "translateX(calc(-100% - 12px))" : "translateX(12px)" }}
          >
            <p className="font-semibold text-ink-900">{bucketLabel(point.at, stepMs)}</p>
            <ul className="mt-2 flex flex-col gap-1">
              {lines.shown.map((k) => (
                <li key={k} className="flex items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-1.5 text-ink-500">
                    <span aria-hidden="true" className={cn("size-2 rounded-full", SERIES[k].swatch)} />
                    {SERIES[k].label}
                  </span>
                  <span className="tabular font-semibold text-ink-900">{formatCents(point[k])}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

/** A ring split into shares, with the total in the middle. */
export function Donut({ parts, total, label }: { parts: { label: string; cents: number; color: string }[]; total: string; label: string }) {
  const sum = parts.reduce((n, p) => n + Math.max(0, p.cents), 0);
  const arcs = slices(parts.map((p) => p.cents));
  const r = 52;
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <svg viewBox="0 0 140 140" className="size-36 shrink-0" role="img" aria-label={label}>
        <circle cx={70} cy={70} r={r} fill="none" stroke="var(--color-mist-100)" strokeWidth={16} />
        {sum > 0 &&
          parts.map((p, i) =>
            arcs[i].end > arcs[i].start ? (
              <path key={p.label} d={arcPath(70, 70, r, arcs[i].start, arcs[i].end)} fill="none" stroke={p.color} strokeWidth={16} className="transition-all duration-700" />
            ) : null,
          )}
        <text x={70} y={66} textAnchor="middle" className="fill-ink-400 text-[9px] font-semibold uppercase">
          Total
        </text>
        <text x={70} y={82} textAnchor="middle" className="fill-ink-900 text-[13px] font-bold tabular">
          {total}
        </text>
      </svg>
      <ul className="flex w-full min-w-0 flex-col gap-1.5 text-sm">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center justify-between gap-3">
            <span className="inline-flex min-w-0 items-center gap-2 text-ink-700">
              <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: p.color }} />
              <span className="truncate">{p.label}</span>
            </span>
            <span className="shrink-0 tabular font-semibold text-ink-900">{formatCents(p.cents)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
