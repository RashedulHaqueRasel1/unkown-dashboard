import { formatTime } from "@/lib/utils/format";
import { fromZoneInput, toZoneInput } from "@/lib/utils/time";
import type { SalesInterval, SalesRow } from "@/types/sales";

/**
 * Sales periods (04, "SalesRow"): an hour or a UTC day, starting on the
 * interval boundary. Pure, so it can be tested.
 */

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export const intervalMs = (interval: SalesInterval) => (interval === "1h" ? HOUR : DAY);

/** "2026-12-01T14:00:00Z": the API's spelling of a period start. */
export function periodIso(ms: number): string {
  return new Date(ms).toISOString().replace(".000Z", "Z");
}

/** The start of the period `iso` falls in: 15:17 → 15:00 for `1h`, 00:00 UTC for `1d`. */
export function floorPeriod(iso: string, interval: SalesInterval): string {
  const ms = Date.parse(iso);
  const size = intervalMs(interval);
  return periodIso(Math.floor(ms / size) * size);
}

export const isAligned = (iso: string, interval: SalesInterval) => !Number.isNaN(Date.parse(iso)) && Date.parse(floorPeriod(iso, interval)) === Date.parse(iso);

/** Whether the period hasn't ended yet, so the API would answer `period_in_future`. */
export const isOpenPeriod = (iso: string, interval: SalesInterval, now: number) => Date.parse(iso) + intervalMs(interval) > now;

/** The latest period that has ended: what "Add data" offers first. */
export function lastEndedPeriod(interval: SalesInterval, now: number): string {
  const size = intervalMs(interval);
  return periodIso(Math.floor(now / size) * size - size);
}

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/**
 * "1 Dec 2026" for a day, "1 Dec 2026, 8:00 pm" for an hour. An hour reads in
 * Bangladesh time like every other time. A day is the API's UTC day (6 am to
 * 6 am in Bangladesh), so it keeps its UTC date.
 */
export function periodLabel(iso: string, interval: SalesInterval): string {
  return interval === "1d" ? day.format(new Date(iso)) : formatTime(iso);
}

/**
 * The form's period: a date ("2026-12-01") for `1d`, a date and hour
 * ("2026-12-01T20:00") for `1h`: the day as the API's UTC date, the hour in
 * Bangladesh time. Back to the API's start, or null when it isn't one.
 */
export function periodFromInput(value: string, interval: SalesInterval): string | null {
  const text = value.trim();
  if (interval === "1h") {
    const at = fromZoneInput(text);
    return at && isAligned(at, interval) ? periodIso(Date.parse(at)) : null;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const ms = Date.parse(`${text}T00:00:00Z`);
  if (Number.isNaN(ms)) return null;
  const iso = periodIso(ms);
  // "2026-02-30" parses as 2 March: only a day that reads back the same is real.
  return iso.slice(0, text.length) === text ? iso : null;
}

/** The other way: what the form shows for a saved period. */
export const periodToInput = (iso: string, interval: SalesInterval) => (interval === "1d" ? new Date(iso).toISOString().slice(0, 10) : toZoneInput(iso));

/** Whether a payout used the period: it then changes only through a correction (F8a). */
export const isLocked = (row: Pick<SalesRow, "lockedAt">) => row.lockedAt !== null;

/** A flagged row that no admin has released yet holds its payouts back. */
export const isHeld = (row: Pick<SalesRow, "flag" | "releasedBy">) => row.flag !== null && row.releasedBy === null;

/** `from` and `to` for the last `days` days, as A50 and A60 take them. */
export function lastDays(days: number, now: number): { from: string; to: string } {
  const to = Math.floor(now / DAY) * DAY + DAY;
  return { from: periodIso(to - days * DAY), to: periodIso(to) };
}
