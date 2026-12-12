import { formatTime } from "@/lib/utils/format";

/**
 * A moment in Bangladesh time, "1 Dec 2026, 9:17 pm" (lib/utils/time). The
 * zone is fixed, so the server and the browser show the same text; hovering
 * shows the UTC time the API keeps.
 */
export function LocalTime({ iso }: { iso: string }) {
  return (
    <time dateTime={iso} title={`${iso.slice(0, 16).replace("T", " ")} UTC`} className="tabular">
      {formatTime(iso)}
    </time>
  );
}
