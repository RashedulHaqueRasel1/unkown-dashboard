import { countries } from "@/lib/utils/countries";
import { APP_TIME_ZONE } from "@/lib/utils/time";

/**
 * How values read on screen (plan, section 8): money always as `$` with two
 * decimals, times in Bangladesh time (lib/utils/time), and
 * codes turned into words. Pure, so it can be tested.
 */

const LOCALE = "en-GB";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** Integer cents to "$1,019.90". */
export const formatCents = (cents: number) => usd.format(cents / 100);

export const formatNumber = (n: number) => whole.format(n);

/** "food_and_drink" → "Food and drink". */
export function humanize(code: string | null | undefined): string {
  const words = (code ?? "").replace(/[_-]+/g, " ").trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1).toLowerCase() : "—";
}

const countryNames = new Map(countries.map((c) => [c.code, c.name]));

/** "BD" → "Bangladesh"; an unknown code shows as itself. */
export const countryName = (code: string) => countryNames.get(code.toUpperCase()) ?? code;

const bands: Record<string, string> = {
  under_1m: "Under $1M",
  "1m_5m": "$1M to $5M",
  "5m_20m": "$5M to $20M",
  over_20m: "Over $20M",
  "250k_1m": "$250K to $1M",
  "1m_3m": "$1M to $3M",
  "3m_5m": "$3M to $5M",
  over_5m: "Over $5M",
};

/** The revenue and raise bands from the application form. */
export const bandLabel = (band: string) => bands[band] ?? humanize(band);

const dateOnly = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short", year: "numeric", timeZone: APP_TIME_ZONE });
const dateTime = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: APP_TIME_ZONE });

/** "1 Dec 2026, 9:17 pm": a moment in Bangladesh time (lib/utils/time), the same on the server and in the browser. */
export function formatTime(iso: string): string {
  const p = Object.fromEntries(dateTime.formatToParts(new Date(iso)).map((part) => [part.type, part.value]));
  return `${p.day} ${p.month} ${p.year}, ${p.hour}:${p.minute} ${String(p.dayPeriod).toLowerCase()}`;
}

/** "1 Dec 2026": a date only, in Bangladesh time, for joined and created dates. */
export const formatDate = (iso: string) => dateOnly.format(new Date(iso));

/** How long something has waited: "12 min", "5h", "3 days". */
export function waitingFor(iso: string, now: number): string {
  const minutes = Math.max(0, Math.floor((now - Date.parse(iso)) / 60_000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days} ${days === 1 ? "day" : "days"}`;
}

/** Whole days since `iso`, for "waiting over 3 days" warnings. */
export const daysSince = (iso: string, now: number) => Math.floor((now - Date.parse(iso)) / 86_400_000);

/** "$4,200,000.00" from a dollars field the person typed, or null when it isn't money. */
export function parseDollarsToCents(text: string): number | null {
  const clean = text.replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const cents = Math.round(Number(clean) * 100);
  return Number.isSafeInteger(cents) ? cents : null;
}

/** "120 KB", "1.2 MB". */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** "JBSWY3DPEHPK3PXP" → ["JBSW", "Y3DP", "EHPK", "3PXP"]: a setup key read and typed four at a time, wrapping only between groups. */
export function groupsOfFour(text: string): string[] {
  return text.replace(/\s+/g, "").match(/.{1,4}/g) ?? [];
}

/** Up to two initials for an avatar: "Arif Rahman" → "AR", "rahim" → "R". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  const letters = parts.length === 1 ? parts[0][0] : `${parts[0][0]}${parts[parts.length - 1][0]}`;
  return letters.toUpperCase();
}

