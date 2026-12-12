import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { Icon, type IconName } from "./Icon";

/** "Nakshi Wear" → "NW": up to two letters for an avatar. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? words[0][0] + words[words.length - 1][0] : (words[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

/**
 * A table row's first cell: a 36px block (a picture, the name's initials, or
 * an icon), the name in bold and one quiet line under it. The block is
 * decoration, so screen readers read the words only.
 */
export function RowLead({ title, subtitle, imageUrl, icon, tone = "navy" }: { title: string; subtitle?: ReactNode; imageUrl?: string | null; icon?: IconName; tone?: "navy" | "green" }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <span
        aria-hidden="true"
        className={cn(
          "hidden size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl text-xs font-bold sm:flex",
          tone === "green" ? "bg-green-50 text-green-700" : "bg-navy-50 text-navy-800",
        )}
      >
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- API-hosted thumbnails, already sized
          <img src={imageUrl} alt="" className="size-full object-cover" loading="lazy" />
        ) : icon ? (
          <Icon name={icon} className="size-[18px]" />
        ) : (
          initialsOf(title)
        )}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-semibold text-ink-900">{title}</span>
        {subtitle && <span className="truncate text-[13px] font-normal text-ink-500">{subtitle}</span>}
      </span>
    </span>
  );
}

/** A thin bar for "how far": raised of the target, used of the limit. `percent` is 0–100 and is clamped. */
export function ProgressBar({ percent, label, className }: { percent: number; label: string; className?: string }) {
  const value = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  return (
    <span role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} className={cn("block h-1.5 w-full overflow-hidden rounded-full bg-mist-100", className)}>
      <span className="block h-full rounded-full bg-green-500" style={{ width: `${value}%` }} />
    </span>
  );
}
