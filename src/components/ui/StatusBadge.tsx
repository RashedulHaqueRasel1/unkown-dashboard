import { cn } from "@/lib/utils/cn";

/**
 * A status as words with a small dot (DESIGN.md, "Badges"). The words always
 * carry the meaning; the colour only helps (plan, section 8).
 */
export type BadgeTone = "neutral" | "live" | "success" | "caution" | "danger";

const tones: Record<BadgeTone, { box: string; dot: string }> = {
  neutral: { box: "border-mist-200 bg-mist-50 text-ink-700", dot: "bg-ink-400" },
  live: { box: "border-navy-100 bg-navy-50 text-navy-800", dot: "bg-green-500" },
  success: { box: "border-success-700/20 bg-success-50 text-success-700", dot: "bg-success-500" },
  caution: { box: "border-caution-700/25 bg-caution-50 text-caution-700", dot: "bg-caution-700" },
  danger: { box: "border-danger-700/25 bg-danger-50 text-danger-700", dot: "bg-danger-700" },
};

export function StatusBadge({ tone = "neutral", children, className }: { tone?: BadgeTone; children: string; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold", tones[tone].box, className)}>
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", tones[tone].dot)} />
      {children}
    </span>
  );
}
