import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui";

/** A screen's top: an optional back link, the title (h1), a line under it, and its actions on the right. */
export function PageHeader({
  title,
  back,
  meta,
  actions,
}: {
  title: ReactNode;
  back?: { href: string; label: string };
  meta?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="-ml-2 mb-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-ink-500 hover:text-ink-900">
            <Icon name="arrowRight" className="size-4 rotate-180" />
            {back.label}
          </Link>
        )}
        <h1 className="text-2xl font-semibold break-words">{title}</h1>
        {meta && <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-ink-500">{meta}</div>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
