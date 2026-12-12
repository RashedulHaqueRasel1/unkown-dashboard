import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, initialsOf } from "@/components/ui";

/**
 * A screen's top: an optional back link, the title (h1), a line under it, and
 * its actions on the right. Detail screens pass `avatar` (a name for its
 * initials, or a picture) to show who or what the page is about.
 */
export function PageHeader({
  title,
  back,
  meta,
  actions,
  avatar,
}: {
  title: ReactNode;
  back?: { href: string; label: string };
  meta?: ReactNode;
  actions?: ReactNode;
  avatar?: { name: string; imageUrl?: string | null };
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back && (
          <Link href={back.href} className="-ml-2 mb-2 inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2 text-sm font-medium text-ink-500 hover:text-green-700">
            <Icon name="arrowRight" className="size-4 rotate-180" />
            {back.label}
          </Link>
        )}
        <div className="flex min-w-0 items-center gap-4">
          {avatar && (
            <span aria-hidden="true" className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-navy-900 font-heading text-lg font-bold text-white shadow-card">
              {avatar.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element -- API-hosted picture, already sized
                <img src={avatar.imageUrl} alt="" className="size-full object-cover" />
              ) : (
                initialsOf(avatar.name)
              )}
            </span>
          )}
          <div className="min-w-0">
            <h1 className="text-2xl font-bold break-words sm:text-[28px] sm:leading-tight">{title}</h1>
            {meta && <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-ink-500">{meta}</div>}
          </div>
        </div>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
