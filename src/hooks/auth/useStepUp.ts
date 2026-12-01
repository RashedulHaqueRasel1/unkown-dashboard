"use client";

import { useCallback, useState } from "react";
import { confirmStepUp } from "@/actions/auth/step-up";
import { useServerAction } from "@/hooks/shared/useServerAction";
import type { ActionResult } from "@/types/shared";
import type { StepUp } from "@/types/auth";

/** Ask for a new code a little before the old one runs out, so it never expires mid-action. */
const MARGIN_MS = 15_000;

/**
 * The authenticator code before a money action or anything that can't be
 * undone (rule S5). A good code is good for 5 minutes of such actions; the
 * token stays in an HttpOnly cookie and only its expiry is known here.
 *
 *   const stepUp = useStepUp();
 *   if (stepUp.needsCode()) → show the code boxes, then stepUp.verify(code)
 *   on `step_up_required` from an action → stepUp.forget(), then ask again
 */
export function useStepUp(now: () => number = Date.now) {
  const { run, pending } = useServerAction(confirmStepUp);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);

  const verify = useCallback(
    async (code: string): Promise<ActionResult<StepUp>> => {
      const res = await run(code);
      if (res.ok) setExpiresAt(Date.parse(res.data.expiresAt));
      return res;
    },
    [run],
  );

  return {
    verify,
    pending,
    needsCode: () => expiresAt === null || expiresAt - MARGIN_MS <= now(),
    forget: () => setExpiresAt(null),
  };
}
