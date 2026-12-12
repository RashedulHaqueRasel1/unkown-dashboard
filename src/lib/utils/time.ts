/**
 * Every time on screen, and every date and time typed into a form, is in
 * Bangladesh time: UTC+6 all year, with no daylight saving. The API keeps and
 * sends UTC; only what people see and type changes. With one fixed zone the
 * server and the browser render the same text, so nothing waits for the
 * browser's own time zone.
 */
export const APP_TIME_ZONE = "Asia/Dhaka";
/** For labels and hints: "Bangladesh time". */
export const ZONE_NAME = "Bangladesh time";
/** The offset as people write it: "GMT+6". */
export const ZONE_OFFSET = "GMT+6";

const OFFSET_MS = 6 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const INPUT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/** "2026-12-08T21:27:00Z" → "2026-12-09T03:27": a datetime-local input's value, in Bangladesh time. */
export function toZoneInput(iso: string | null): string {
  if (!iso) return "";
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? "" : new Date(ms + OFFSET_MS).toISOString().slice(0, 16);
}

/** "2026-12-09T03:27" in Bangladesh time → "2026-12-08T21:27:00.000Z", or null when it isn't a date and time. */
export function fromZoneInput(value: string): string | null {
  const text = value.trim();
  if (!INPUT.test(text)) return null;
  const ms = Date.parse(`${text}:00+06:00`);
  if (Number.isNaN(ms)) return null;
  // "2026-02-30T10:00" rolls over to March: only a value that reads back the same is real.
  return toZoneInput(new Date(ms).toISOString()) === text ? new Date(ms).toISOString() : null;
}

/** Today's date in Bangladesh, "2026-12-09", or `plusDays` later. For date inputs. */
export const zoneDay = (now: number, plusDays = 0) => new Date(now + OFFSET_MS + plusDays * DAY_MS).toISOString().slice(0, 10);

/** The moment a Bangladesh calendar day starts: "2026-12-09" → "2026-12-08T18:00:00.000Z". */
export const zoneDayStart = (date: string) => new Date(Date.parse(`${date}T00:00:00+06:00`)).toISOString();
