import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";
import { Icon, type IconName } from "./Icon";

/** An empty screen or section: what goes here, and the one thing to do next. */
export function EmptyState({
  icon,
  title,
  children,
  action,
  className,
}: {
  icon: IconName;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-12 text-center", className)}>
      <span className="flex size-12 items-center justify-center rounded-xl border border-sand-200 text-ink-900">
        <Icon name={icon} className="size-6" />
      </span>
      <h2 className="mt-4 text-lg font-medium text-ink-900">{title}</h2>
      {children && <p className="mt-1.5 max-w-sm text-sm text-ink-500">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
