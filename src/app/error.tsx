"use client";

import { PageErrorView } from "@/components/shared/PageErrorView";

/** Any screen that fails to load or refresh shows this instead of crashing. */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <main id="main" className="flex flex-1 items-center justify-center">
      <PageErrorView error={error} retry={retry} />
    </main>
  );
}
