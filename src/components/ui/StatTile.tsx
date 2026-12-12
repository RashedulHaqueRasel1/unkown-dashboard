import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { Icon, type IconName } from "./Icon";

/**
 * A number tile (DESIGN.md, "Stat tile"): a caps label, the figure in the
 * heading face and a tinted icon block. `tone` colours the icon block only;
 * the words carry the meaning. With `href` the whole tile opens that view,
 * and `current` marks the view on screen.
 */
export type StatTone = "navy" | "green" | "caution" | "danger";

const iconTones: Record<StatTone, string> = {
  navy: "bg-navy-50 text-navy-800",
  green: "bg-green-50 text-green-700",
  caution: "bg-caution-50 text-caution-700",
  danger: "bg-danger-50 text-danger-700",
};

export type StatTileProps = {
  label: string;
  /** A count (formatted here), any text such as money, or null when it didn't load. */
  value: number | string | null;
  hint?: ReactNode;
  icon: IconName;
  tone?: StatTone;
  href?: string;
  current?: boolean;
};

export function StatTile({ label, value, hint, icon, tone = "navy", href, current = false }: StatTileProps) {
  const figure = value === null ? "—" : typeof value === "number" ? value.toLocaleString("en") : value;
  const body = (
    <>
      <div className="min-w-0">
        <p className="label-caps truncate text-ink-400">{label}</p>
        {/* Long figures, such as "$900,000.00", step down until the tile is wide enough to show them whole. */}
        <p className={cn("mt-2 truncate font-heading leading-tight font-bold text-ink-900 tabular 2xl:text-[26px]", figure.length > 8 ? "text-lg sm:text-xl" : "text-2xl sm:text-[26px]")}>{figure}</p>
        {hint && <p className="mt-1 truncate text-xs text-ink-500">{hint}</p>}
      </div>
      <span aria-hidden="true" className={cn("hidden size-11 shrink-0 items-center justify-center rounded-xl sm:flex", iconTones[tone])}>
        <Icon name={icon} className="size-5" />
      </span>
    </>
  );
  const box = cn("card relative flex items-start justify-between gap-3 p-4 sm:p-5", current && "border-navy-900 ring-1 ring-navy-900");
  if (!href) return <div className={box}>{body}</div>;
  return (
    <Link href={href} aria-current={current ? "page" : undefined} className={cn(box, "transition-colors hover:border-navy-300 focus-visible:outline-2 focus-visible:outline-green-500")}>
      {body}
    </Link>
  );
}

/** Up to four tiles in a row on wide screens, two on phones. */
export function StatGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4", className)}>{children}</div>;
}
