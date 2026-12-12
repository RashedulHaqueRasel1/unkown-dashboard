"use client";

import { usePageError } from "@/hooks/shared/usePageError";
import { ErrorState } from "@/components/ui";

/**
 * What a screen shows when it fails to load or refresh, instead of a crash.
 * When React couldn't read the server's answer it shows nothing and recovers by itself.
 */
export function PageErrorView({ error, retry }: { error: unknown; retry: () => void }) {
  const page = usePageError(error, retry);
  // Nothing to read: the screen quietly asks the server again (or reloads)
  if (page.recovering) return <div aria-busy="true" className="min-h-[40vh] flex-1" />;
  return (
    <ErrorState
      title="Something went wrong"
      message="This screen couldn't load. Try again; if it keeps happening, reload the page."
      action={
        <button
          type="button"
          onClick={page.retry}
          disabled={page.retrying}
          className="inline-flex h-11 items-center justify-center rounded-full border border-ink-900/20 px-5 text-sm font-semibold text-ink-900 transition-colors hover:border-ink-900 disabled:cursor-wait disabled:opacity-70"
        >
          {page.retrying ? "Trying again…" : "Try again"}
        </button>
      }
    />
  );
}
