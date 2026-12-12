import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

/**
 * Buttons (DESIGN.md, section 4): 10px corners, 44px tall, semibold. One primary button per
 * view (plan, section 7); the label says what happens, never "Submit" or "OK".
 */
export type ButtonTone = "primary" | "secondary" | "danger" | "quiet" | "accent";

const tones: Record<ButtonTone, string> = {
  primary: "bg-navy-900 text-white shadow-sm hover:bg-navy-800",
  secondary: "border border-mist-300 bg-white text-ink-900 hover:border-navy-900 hover:bg-mist-50",
  danger: "bg-danger-700 text-white shadow-sm hover:bg-danger-700/90",
  quiet: "text-ink-700 hover:bg-mist-100 hover:text-ink-900",
  accent: "bg-green-700 text-white shadow-sm hover:bg-green-800",
};

export const buttonClass = (tone: ButtonTone = "secondary", className?: string) =>
  cn(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
    tones[tone],
    className,
  );

export function Button({
  tone = "secondary",
  busy = false,
  busyLabel,
  className,
  children,
  type = "button",
  disabled,
  ...rest
}: ComponentProps<"button"> & { tone?: ButtonTone; busy?: boolean; busyLabel?: string }) {
  return (
    <button type={type} disabled={disabled || busy} aria-busy={busy || undefined} className={buttonClass(tone, cn(busy && "cursor-wait", className))} {...rest}>
      {busy && <span className="size-4 animate-spin rounded-full border-2 border-current/30 border-t-current motion-reduce:animate-none" aria-hidden="true" />}
      {busy && busyLabel ? busyLabel : children}
    </button>
  );
}

export function ButtonLink({
  href,
  tone = "secondary",
  className,
  shortcut,
  children,
}: {
  href: string;
  tone?: ButtonTone;
  className?: string;
  /** A keyboard shortcut target (lib/ui/shortcuts), such as "row". */
  shortcut?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} data-shortcut={shortcut} className={buttonClass(tone, className)}>
      {children}
    </Link>
  );
}
