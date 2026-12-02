"use client";

import { useCallback, useState, type FormEvent } from "react";
import { cancelInvestment, previewPayout, runPayout, setAutoRenew } from "@/actions/investments/investments";
import { useDialogForm } from "@/hooks/shared/useForm";
import { useIdempotencyKey } from "@/hooks/shared/useIdempotencyKey";
import { usePreviewForm } from "@/hooks/shared/usePreviewForm";
import { useStepUpForm } from "@/hooks/shared/useStepUpForm";
import { emptyPayout, previewProblem, type PayoutInput } from "@/lib/investments/form";
import { formatCents } from "@/lib/utils/format";
import type { InvestmentAdmin } from "@/types/investments";

type Reason = { reason: string };

/**
 * What an admin does on an investment's page (flow F14): run a stuck payout
 * by hand after a preview, cancel a running one, or turn auto-renew off or
 * on. Each opens with a clean message.
 */
export function useInvestmentActions(investment: Pick<InvestmentAdmin, "id" | "plan" | "amountCents" | "autoRenew">) {
  const { id, plan, amountCents, autoRenew } = investment;
  const [notice, say] = useState<string | null>(null);
  const { key, renew } = useIdempotencyKey();

  const payout = usePreviewForm(
    useCallback((v: PayoutInput) => previewPayout(id, v), [id]),
    useCallback((v: PayoutInput) => runPayout(id, v, key), [id, key]),
    emptyPayout(),
    {
      onSuccess: useCallback(
        (inv: InvestmentAdmin) => {
          renew();
          say(inv.result ? `Paid out. ${formatCents(inv.result.payoutCents)} is in the investor's Available, and they've been told as for any payout.` : "Paid out.");
        },
        [renew],
      ),
    },
  );
  // The preview breaks the Low risk floor or doesn't add up: it can't be confirmed (plan F14).
  const problem = payout.preview ? previewProblem({ plan, amountCents }, payout.preview) : null;
  const ready = payout.ready && !problem;
  const { submit: sendPayout, open: openPayout } = payout;

  const cancel = useStepUpForm(
    useCallback((v: Reason) => cancelInvestment(id, v.reason), [id]),
    { reason: "" },
    { onSuccess: useCallback(() => say(`Cancelled. The whole ${formatCents(amountCents)} is back in the investor's Available, with no fee. They aren't notified.`), [amountCents]) },
  );

  const renewal = useDialogForm(
    useCallback((v: Reason) => setAutoRenew(id, !autoRenew, v.reason), [id, autoRenew]),
    { reason: "" },
    { onSuccess: useCallback((inv: InvestmentAdmin) => say(inv.autoRenew ? "Auto-renew is on." : "Auto-renew is off. It pays out into their wallet at the end."), []) },
  );

  const fresh = <F extends { open: () => void }>(form: F, start?: () => void): F => ({
    ...form,
    open: () => {
      say(null);
      start?.();
      form.open();
    },
  });

  return {
    notice,
    payout: {
      ...payout,
      problem,
      ready,
      open: useCallback(() => {
        say(null);
        renew();
        openPayout();
      }, [renew, openPayout]),
      // Enter in a field never sends a payout that wasn't previewed, or whose preview can't be confirmed.
      submit: useCallback(
        (e?: FormEvent) => {
          e?.preventDefault();
          return ready ? sendPayout() : Promise.resolve(null);
        },
        [ready, sendPayout],
      ),
    },
    cancel: fresh(cancel),
    renewal: fresh(renewal),
  };
}
