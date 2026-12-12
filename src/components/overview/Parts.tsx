"use client";

import type { ReactNode } from "react";
import { useCountUp, useNow } from "@/hooks/overview/useTicker";
import { Icon, type IconName } from "@/components/ui";
import { ago, changeText, countdownText } from "@/lib/overview/format";
import { RANGE_LABELS } from "@/lib/overview/range";
import { cn } from "@/lib/utils/cn";
import { formatCents, formatNumber } from "@/lib/utils/format";
import type { LiveMode, OverviewRange } from "@/types/overview";

/** Small building blocks of the live Overview. */

const flash = (rising: boolean | null) => (rising === null ? "" : rising ? "animate-flash-up" : "animate-flash-down");

/** Money that counts up to its new value and flashes green or red when it moves. */
export function LiveMoney({ cents, className }: { cents: number; className?: string }) {
  const { shown, rising } = useCountUp(cents);
  return <span className={cn("tabular rounded-md", flash(rising), className)}>{formatCents(shown)}</span>;
}

/** A count that counts up to its new value. */
export function LiveCount({ value, className }: { value: number; className?: string }) {
  const { shown, rising } = useCountUp(value);
  return <span className={cn("tabular rounded-md", flash(rising), className)}>{formatNumber(shown)}</span>;
}

/** "+12.5% vs yesterday by now". Up is green for money coming in; `invert` makes up red (money going out). */
export function Change({ percent, against, invert = false }: { percent: number | null; against: string | null; invert?: boolean }) {
  const text = changeText(percent);
  if (text === null || against === null) return <span className="text-xs text-ink-400">{against === null ? "All time" : "New in this period"}</span>;
  const good = percent === 0 ? null : (percent! > 0) !== invert;
  return (
    <span className="inline-flex items-center gap-1 text-xs">
      <span
        className={cn(
          "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-semibold tabular",
          good === null ? "bg-mist-100 text-ink-500" : good ? "bg-green-50 text-green-700" : "bg-danger-50 text-danger-700",
        )}
      >
        {percent! > 0 && <Icon name="arrowRight" className="size-3 -rotate-45" />}
        {percent! < 0 && <Icon name="arrowRight" className="size-3 rotate-45" />}
        {text}
      </span>
      <span className="text-ink-400">{against}</span>
    </span>
  );
}

export type KpiTone = "navy" | "green" | "caution" | "danger";
const toneBox: Record<KpiTone, string> = {
  navy: "bg-navy-50 text-navy-800",
  green: "bg-green-50 text-green-700",
  caution: "bg-caution-50 text-caution-700",
  danger: "bg-danger-50 text-danger-700",
};

/** A headline figure: label, a counting value, the change against the period before, and a line under it. */
export function Kpi({
  label,
  icon,
  tone = "navy",
  value,
  change,
  foot,
  dim = false,
}: {
  label: string;
  icon: IconName;
  tone?: KpiTone;
  value: ReactNode;
  change?: ReactNode;
  foot?: ReactNode;
  dim?: boolean;
}) {
  return (
    <div className={cn("card relative flex flex-col gap-2 p-4 transition-opacity sm:p-5", dim && "opacity-60")}>
      <div className="flex items-start justify-between gap-3">
        <p className="label-caps truncate text-ink-400">{label}</p>
        <span aria-hidden="true" className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", toneBox[tone])}>
          <Icon name={icon} className="size-[18px]" />
        </span>
      </div>
      <p className="-mt-2 truncate font-heading text-xl leading-tight font-bold text-ink-900 sm:text-[24px]">{value}</p>
      {change && <div className="min-h-5">{change}</div>}
      {foot && <p className="truncate text-xs text-ink-500">{foot}</p>}
    </div>
  );
}

/** "● Live · updated 3s ago", or that it is polling while the stream reconnects. */
export function LiveBadge({ mode, updatedAt, start }: { mode: LiveMode; updatedAt: number | null; start: number }) {
  const now = useNow(start);
  const live = mode === "live";
  return (
    <span
      role="status"
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold",
        live ? "border-green-200 bg-green-50 text-green-800" : "border-mist-300 bg-white text-ink-500",
      )}
    >
      <span className="relative flex size-2.5" aria-hidden="true">
        {live && <span className="animate-live-ping absolute inline-flex size-full rounded-full bg-green-400" />}
        <span className={cn("relative inline-flex size-2.5 rounded-full", live ? "bg-green-500" : mode === "polling" ? "bg-caution-700" : "bg-mist-300")} />
      </span>
      {live ? "Live" : mode === "polling" ? "Reconnecting · checking every 10s" : "Connecting…"}
      {updatedAt !== null && <span className="font-normal text-ink-400">· updated {ago(updatedAt, now)}</span>}
    </span>
  );
}

const dhaka = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });

/** The time in Bangladesh, ticking. */
export function Clock({ start }: { start: number }) {
  const now = useNow(start);
  return (
    <span className="tabular text-sm text-ink-500">
      {dhaka.format(now)} · Bangladesh time
    </span>
  );
}

/** A countdown that ticks every second: "2d 04:05:09". */
export function Countdown({ at, start, className }: { at: string; start: number; className?: string }) {
  const now = useNow(start);
  const text = countdownText(at, now);
  const soon = Date.parse(at) - now < 3_600_000;
  return (
    <time dateTime={at} className={cn("tabular font-semibold", soon ? "text-caution-700" : "text-ink-900", className)}>
      {text}
    </time>
  );
}

/** The time filters, as a row of chips that scrolls sideways on phones. */
export function RangeChips({ ranges, value, onChange, busy }: { ranges: readonly OverviewRange[]; value: OverviewRange; onChange: (r: OverviewRange) => void; busy: boolean }) {
  return (
    <div role="radiogroup" aria-label="Time period" aria-busy={busy} className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 whitespace-nowrap">
      {ranges.map((r) => {
        const on = r === value;
        return (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(r)}
            className={cn(
              "min-h-9 shrink-0 rounded-full border px-3.5 text-sm font-semibold transition-colors",
              on ? "border-navy-900 bg-navy-900 text-white" : "border-mist-300 bg-white text-ink-700 hover:border-navy-300 hover:text-navy-900",
            )}
          >
            {RANGE_LABELS[r]}
          </button>
        );
      })}
    </div>
  );
}

/** A labelled bar that grows in, for shares of a whole. */
export function Meter({ label, value, max, right, tone = "green" }: { label: ReactNode; value: number; max: number; right: ReactNode; tone?: "green" | "navy" | "caution" | "danger" }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  const bar = { green: "bg-green-500", navy: "bg-navy-700", caution: "bg-caution-700", danger: "bg-danger-700" }[tone];
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 truncate text-ink-700">{label}</span>
        <span className="shrink-0 tabular text-ink-900">{right}</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-mist-100">
        <div key={Math.round(pct)} className={cn("animate-grow-x h-full rounded-full transition-[width] duration-700", bar)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Label and value rows inside a panel. */
export function Rows({ items }: { items: { label: ReactNode; value: ReactNode; hint?: ReactNode }[] }) {
  return (
    <dl className="divide-y divide-mist-200">
      {items.map((item, i) => (
        <div key={i} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
          <dt className="min-w-0 text-ink-500">
            {item.label}
            {item.hint && <span className="block text-xs text-ink-400">{item.hint}</span>}
          </dt>
          <dd className="shrink-0 text-right font-semibold text-ink-900">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A panel's heading row with an optional note on the right. */
export function Section({ title, note, actions, children, className }: { title: string; note?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("card flex min-w-0 flex-col p-5 sm:p-6", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-bold text-ink-900">{title}</h2>
          {note && <p className="mt-0.5 text-xs text-ink-500">{note}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      <div className="mt-4 flex-1">{children}</div>
    </section>
  );
}
