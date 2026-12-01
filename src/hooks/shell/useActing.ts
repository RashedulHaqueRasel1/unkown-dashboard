"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { stopActingAs } from "@/actions/companies/manage";
import { useServerAction } from "@/hooks/shared/useServerAction";

/** "Stop" on the acting-as bar (flow F10): back to the admin's own view, on that company's page. */
export function useStopActing() {
  const router = useRouter();
  const { run, pending } = useServerAction(stopActingAs);

  const stop = useCallback(async () => {
    const res = await run();
    const company = res.ok ? res.data : null;
    router.push(company ? `/companies/${encodeURIComponent(company.id)}` : "/companies");
    router.refresh();
  }, [run, router]);

  return { stop, pending };
}
