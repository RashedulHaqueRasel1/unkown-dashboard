import { TilesSkeleton } from "@/components/shell/Skeletons";
import { Skeleton } from "@/components/ui";

/**
 * What the investor page shows while a part loads, shaped like the part that
 * is coming so nothing jumps when it arrives (plan, section 6).
 */

export function InvestorHeaderSkeleton() {
  return (
    <div aria-busy="true">
      <Skeleton className="h-5 w-24" />
      <div className="mt-4 flex items-center gap-4">
        <Skeleton className="size-14 rounded-2xl" />
        <Skeleton className="h-8 w-64" />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-5 w-20 rounded-full" />
        <Skeleton className="h-5 w-28 rounded-full" />
      </div>
      <div className="mt-6">
        <TilesSkeleton />
      </div>
      <div className="mt-6 flex flex-wrap gap-2">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-11 w-36" />
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}

/** Two panels of label and value pairs: Profile, Wallet. */
export function PanelsSkeleton({ panels = 2 }: { panels?: number }) {
  return (
    <div aria-busy="true" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {Array.from({ length: panels }, (_, p) => (
        <div key={p} className="card p-5 sm:p-6">
          <Skeleton className="h-6 w-32" />
          <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i}>
                <Skeleton className="h-3 w-20" />
                <Skeleton className="mt-2 h-4 w-36" />
              </div>
            ))}
          </div>
        </div>
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  );
}

/** A table's head and rows: Investments, Devices, Activity. */
export function RowsSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div aria-busy="true" className="card overflow-hidden">
      <div className="border-b border-mist-200 bg-mist-50 px-5 py-3">
        <Skeleton className="h-3 w-48" />
      </div>
      <div className="divide-y divide-mist-200">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-4 px-5 py-3.5">
            <Skeleton className="size-9 shrink-0" />
            <div className="flex-1">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="mt-2 h-3 w-1/2" />
            </div>
            <Skeleton className="hidden h-5 w-20 rounded-full sm:block" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}

/** The identity check: decision bar, photos and the side column. */
export function KycSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-6">
      <div className="card flex items-center gap-4 p-5">
        <Skeleton className="size-12" />
        <div className="flex-1">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="mt-2 h-3 w-64" />
        </div>
        <Skeleton className="hidden h-11 w-56 sm:block" />
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="card p-5 sm:p-6">
          <Skeleton className="h-6 w-28" />
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="aspect-[4/3] w-full rounded-2xl" />
            ))}
          </div>
        </div>
        <div className="card p-5 sm:p-6">
          <Skeleton className="h-6 w-24" />
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="mt-4 flex gap-3">
              <Skeleton className="size-7" />
              <div className="flex-1">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="mt-1.5 h-3 w-44" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}

/** Notes: a box to write in and a few notes. */
export function NotesSkeleton() {
  return (
    <div aria-busy="true" className="card p-5 sm:p-6">
      <Skeleton className="h-24 w-full" />
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="mt-5">
          <Skeleton className="h-3 w-40" />
          <Skeleton className="mt-2 h-4 w-full" />
        </div>
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  );
}
