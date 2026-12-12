import { formatCents } from "@/lib/utils/format";
import { APP_TIME_ZONE } from "@/lib/utils/time";
import type { FlowPoint, ReserveState } from "@/types/overview";

/** How the Overview's figures read: countdowns, changes, compact money and chart labels. Pure. */

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Days, hours, minutes and seconds left until `at`; all zero once it has passed. */
export function timeLeft(at: string, now: number) {
  const ms = Math.max(0, Date.parse(at) - now);
  return {
    done: ms === 0,
    days: Math.floor(ms / DAY),
    hours: Math.floor((ms % DAY) / HOUR),
    minutes: Math.floor((ms % HOUR) / MINUTE),
    seconds: Math.floor((ms % MINUTE) / SECOND),
  };
}

const two = (n: number) => String(n).padStart(2, "0");

/** "2d 04:05:09", "04:05:09", or "Now" once it has passed. Ticks every second. */
export function countdownText(at: string, now: number): string {
  const t = timeLeft(at, now);
  if (t.done) return "Now";
  const clock = `${two(t.hours)}:${two(t.minutes)}:${two(t.seconds)}`;
  return t.days ? `${t.days}d ${clock}` : clock;
}

/** "3s ago", "4m ago", "2h ago", "3d ago". */
export function ago(at: string | number, now: number): string {
  const ms = Math.max(0, now - (typeof at === "number" ? at : Date.parse(at)));
  if (ms < MINUTE) return `${Math.floor(ms / SECOND)}s ago`;
  if (ms < HOUR) return `${Math.floor(ms / MINUTE)}m ago`;
  if (ms < DAY) return `${Math.floor(ms / HOUR)}h ago`;
  return `${Math.floor(ms / DAY)}d ago`;
}

/** "+12.5%", "−3%", "0%", or null when there is nothing to compare with. */
export function changeText(percent: number | null): string | null {
  if (percent === null) return null;
  if (percent === 0) return "0%";
  const abs = Math.abs(percent);
  const text = abs >= 1000 ? `${Math.round(abs / 100) / 10}k` : String(Math.round(abs * 10) / 10);
  return `${percent > 0 ? "+" : "−"}${text}%`;
}

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

/** "$1.2M", "$48.6K", "$950": for chart axes, where space is short. */
export function compactMoney(cents: number): string {
  const dollars = cents / 100;
  if (Math.abs(dollars) < 1000) return formatCents(Math.round(dollars) * 100).replace(/\.00$/, "");
  return `${dollars < 0 ? "-" : ""}$${compact.format(Math.abs(dollars))}`;
}

/** How long an approval took on average: "45m", "3h 10m", "2d 4h". */
export function durationText(ms: number | null): string {
  if (ms === null) return "—";
  if (ms < MINUTE) return `${Math.max(1, Math.round(ms / SECOND))}s`;
  if (ms < HOUR) return `${Math.round(ms / MINUTE)}m`;
  if (ms < DAY) return `${Math.floor(ms / HOUR)}h ${Math.round((ms % HOUR) / MINUTE)}m`;
  return `${Math.floor(ms / DAY)}d ${Math.round((ms % DAY) / HOUR)}h`;
}

const clock = new Intl.DateTimeFormat("en-GB", { timeZone: APP_TIME_ZONE, hour: "2-digit", minute: "2-digit", hour12: false });
const day = new Intl.DateTimeFormat("en-GB", { timeZone: APP_TIME_ZONE, day: "numeric", month: "short" });

/** A chart bucket's label: the time for buckets under a day, the date otherwise. */
export const bucketLabel = (at: string, stepMs: number) => (stepMs < DAY ? clock.format(new Date(at)) : day.format(new Date(at)));

/** The largest value on the chart, rounded up to a tidy axis top (1, 2 or 5 × 10ⁿ). */
export function niceMax(values: number[]): number {
  const max = Math.max(0, ...values);
  if (max === 0) return 100;
  const power = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * power >= max) ?? 10;
  return step * power;
}

/** A smooth SVG line through the points (monotone, so it never overshoots below zero). */
export function linePath(points: { x: number; y: number }[]): string {
  if (!points.length) return "";
  if (points.length === 1) return `M${points[0].x},${points[0].y}`;
  let d = `M${points[0].x},${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1];
    const q = points[i];
    const mid = (p.x + q.x) / 2;
    d += ` C${mid},${p.y} ${mid},${q.y} ${q.x},${q.y}`;
  }
  return d;
}

/** The series' totals per key, to check against the cards. */
export const seriesTotal = (series: FlowPoint[], key: keyof Omit<FlowPoint, "at">) => series.reduce((n, p) => n + p[key], 0);

/** How much of the coming payouts the reserve covers, 0 to 100 (capped). */
export function coverage(reserveCents: number, dueCents: number): number {
  if (dueCents <= 0) return 100;
  if (reserveCents <= 0) return 0;
  return Math.min(100, Math.round((reserveCents / dueCents) * 100));
}

export const RESERVE_TEXT: Record<ReserveState, { label: string; tone: "success" | "caution" | "danger" }> = {
  ok: { label: "Healthy", tone: "success" },
  low: { label: "Low", tone: "caution" },
  short: { label: "Short", tone: "danger" },
};

/** Arc slices for a donut: each value's start and end angle in radians, starting at the top. */
export function slices(values: number[]): { start: number; end: number }[] {
  const total = values.reduce((n, v) => n + Math.max(0, v), 0);
  let angle = -Math.PI / 2;
  return values.map((v) => {
    const sweep = total ? (Math.max(0, v) / total) * Math.PI * 2 : 0;
    const slice = { start: angle, end: angle + sweep };
    angle += sweep;
    return slice;
  });
}

/** An SVG arc path for one donut slice. */
export function arcPath(cx: number, cy: number, r: number, start: number, end: number): string {
  if (end - start >= Math.PI * 2 - 1e-6) return `M${cx},${cy - r} A${r},${r} 0 1 1 ${cx - 0.01},${cy - r}`;
  const large = end - start > Math.PI ? 1 : 0;
  const x1 = cx + r * Math.cos(start);
  const y1 = cy + r * Math.sin(start);
  const x2 = cx + r * Math.cos(end);
  const y2 = cy + r * Math.sin(end);
  return `M${x1.toFixed(2)},${y1.toFixed(2)} A${r},${r} 0 ${large} 1 ${x2.toFixed(2)},${y2.toFixed(2)}`;
}

/** Eases a count-up: fast at first, slow into the final figure. */
export const easeOut = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;
