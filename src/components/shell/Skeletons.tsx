import { Skeleton } from "@/components/ui";
import { ConsolePage } from "./ConsoleShell";

/**
 * What a screen shows while it loads, shaped like what is coming so nothing
 * jumps when it arrives (plan, section 6). `SignedIn` shows `ListSkeleton`
 * unless a screen passes its own.
 */

function HeaderSkeleton({ back = false }: { back?: boolean }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 flex-1">
        {back && <Skeleton className="mb-4 h-4 w-24" />}
        <Skeleton className="h-8 w-56" />
        <Skeleton className="mt-3 h-4 w-full max-w-md" />
      </div>
      <Skeleton className="h-11 w-36" />
    </div>
  );
}

/** Four number tiles. */
export function TilesSkeleton({ tiles = 4 }: { tiles?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {Array.from({ length: tiles }, (_, i) => (
        <div key={i} className="card flex items-start justify-between gap-3 p-4 sm:p-5">
          <div className="flex-1">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="mt-3 h-7 w-16" />
            <Skeleton className="mt-2 h-3 w-28" />
          </div>
          <Skeleton className="hidden size-11 sm:block" />
        </div>
      ))}
    </div>
  );
}

/** A table card: head row and rows with a lead cell, text and a badge. */
export function TableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div className="card overflow-hidden">
      <div className="flex gap-8 border-b border-mist-200 bg-mist-50 px-5 py-4">
        {["w-24", "w-16", "w-20", "w-14"].map((w, i) => (
          <Skeleton key={i} className={`h-3 ${w}`} />
        ))}
      </div>
      <div className="divide-y divide-mist-200">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-4 px-5 py-3.5">
            <Skeleton className="size-9 shrink-0" />
            <div className="min-w-0 flex-1">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="mt-2 h-3 w-1/2" />
            </div>
            <Skeleton className="hidden h-5 w-20 rounded-full sm:block" />
            <Skeleton className="hidden h-4 w-24 md:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** A list screen: title, tiles, tabs, the search card and the table. */
export function ListSkeleton({ tiles = true }: { tiles?: boolean }) {
  return (
    <ConsolePage>
      <div aria-busy="true">
        <HeaderSkeleton />
        {tiles && (
          <div className="mt-6">
            <TilesSkeleton />
          </div>
        )}
        <div className="mt-8 flex gap-2 border-b border-mist-200 pb-3">
          {["w-12", "w-20", "w-16", "w-20", "w-14"].map((w, i) => (
            <Skeleton key={i} className={`h-5 ${w}`} />
          ))}
        </div>
        <div className="card mt-5 flex flex-col gap-3 p-3 sm:p-4 lg:flex-row">
          <Skeleton className="h-11 flex-1" />
          <Skeleton className="h-11 w-full lg:w-44" />
          <Skeleton className="h-11 w-full lg:w-44" />
        </div>
        <div className="mt-4">
          <TableSkeleton />
        </div>
        <span className="sr-only">Loading…</span>
      </div>
    </ConsolePage>
  );
}

/** A detail screen: back link and title, tiles, tabs, then a wide panel beside a narrow one. */
export function DetailSkeleton({ tiles = true }: { tiles?: boolean }) {
  return (
    <ConsolePage>
      <div aria-busy="true">
        <HeaderSkeleton back />
        {tiles && (
          <div className="mt-6">
            <TilesSkeleton />
          </div>
        )}
        <div className="mt-8 flex gap-2 border-b border-mist-200 pb-3">
          {["w-16", "w-14", "w-20", "w-12"].map((w, i) => (
            <Skeleton key={i} className={`h-5 ${w}`} />
          ))}
        </div>
        <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          {[6, 4].map((n, p) => (
            <div key={p} className="card p-5 sm:p-6">
              <Skeleton className="h-6 w-36" />
              <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                {Array.from({ length: n }, (_, i) => (
                  <div key={i}>
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="mt-2 h-4 w-36" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <span className="sr-only">Loading…</span>
      </div>
    </ConsolePage>
  );
}
