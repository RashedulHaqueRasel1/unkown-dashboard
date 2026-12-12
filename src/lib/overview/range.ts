import { OVERVIEW_RANGES } from "@/lib/api/schemas/overview";
import type { OverviewRange } from "@/types/overview";

/** The Overview's time filters, kept in the address as `?range=`. Pure. */

export { OVERVIEW_RANGES };

export const DEFAULT_RANGE: OverviewRange = "today";

/** Chip text, short enough for a row of chips on a phone. */
export const RANGE_LABELS: Record<OverviewRange, string> = {
  today: "Today",
  "4h": "4h",
  "12h": "12h",
  "24h": "24h",
  "3d": "3 days",
  "7d": "7 days",
  "15d": "15 days",
  "1m": "1 month",
  "2m": "2 months",
  "3m": "3 months",
  "4m": "4 months",
  "5m": "5 months",
  "6m": "6 months",
  all: "All time",
};

/** "in the last 7 days", for card hints. */
export function rangePhrase(range: OverviewRange): string {
  if (range === "today") return "today";
  if (range === "all") return "all time";
  return `in the last ${RANGE_LABELS[range].replace(/^(\d+)h$/, "$1 hours")}`;
}

/** What the comparison is against: "vs yesterday", "vs the 7 days before". */
export function comparePhrase(range: OverviewRange): string | null {
  if (range === "all") return null;
  if (range === "today") return "vs yesterday by now";
  return `vs the ${RANGE_LABELS[range].replace(/^(\d+)h$/, "$1 hours")} before`;
}

export const isRange = (value: unknown): value is OverviewRange => typeof value === "string" && (OVERVIEW_RANGES as readonly string[]).includes(value);

/** `?range=` from the address; anything else is today. */
export const parseRange = (value: unknown): OverviewRange => (isRange(value) ? value : DEFAULT_RANGE);
