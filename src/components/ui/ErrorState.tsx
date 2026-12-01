import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { Icon } from "./Icon";
import { RetryButton } from "./RetryButton";

/**
 * A screen or section that couldn't load. Says what happened in plain words
 * and offers "Try again", so the investor is never stuck.
 */
export function ErrorState({
  title = "This didn't load",
  message,
  action,
  className,
}: {
  title?: string;
  message: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div role="alert" className={cn("flex flex-col items-center px-6 py-12 text-center", className)}>
      <span className="flex size-12 items-center justify-center rounded-xl border border-danger-700/20 bg-danger-50 text-danger-700">
        <Icon name="alert" className="size-6" />
      </span>
      <h2 className="mt-4 text-lg font-medium text-ink-900">{title}</h2>
      <p className="mt-1.5 max-w-sm text-sm text-ink-500">{message}</p>
      <div className="mt-6">{action ?? <RetryButton />}</div>
    </div>
  );
}
