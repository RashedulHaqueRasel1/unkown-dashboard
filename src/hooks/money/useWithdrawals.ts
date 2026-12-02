"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { approveWithdrawal, approveWithdrawals, holdWithdrawal, rejectWithdrawal, releaseWithdrawalHold } from "@/actions/money/withdrawals";
import { useDialogForm } from "@/hooks/shared/useForm";
import { useIdempotencyKey } from "@/hooks/shared/useIdempotencyKey";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { useStepUpForm } from "@/hooks/shared/useStepUpForm";
import { invalid } from "@/lib/api/errors";
import { BATCH_MAX, amountTypedError, batchSummary } from "@/lib/money/form";
import { formatCents } from "@/lib/utils/format";
import type { BatchResult, WithdrawalAdmin } from "@/types/money";
import type { ActionResult } from "@/types/shared";

type Reason = { reason: string };
/** A reason and the amount typed again. */
type Confirmed = { reason: string; confirm: string };

/** The typed amount is checked here, before any code is asked for; the API never sees it. */
const typedFirst = <T,>(typed: string, cents: number, send: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> => {
  const error = amountTypedError(typed, cents);
  return error ? Promise.resolve({ ok: false, error: invalid({ confirm: error }) }) : send();
};

/**
 * Deciding one withdrawal (flow F13): approve with a code, reject with a
 * reason the investor reads, or hold it while someone checks. From the
 * queue, approving or rejecting moves on to the next one (`nextHref`).
 */
export function useWithdrawalDecision(id: string, { amountCents, nextHref }: { amountCents: number; nextHref?: string | null }) {
  const router = useRouter();
  const [notice, say] = useState<string | null>(null);
  const [releaseError, setReleaseError] = useState<string | null>(null);
  const { key: approveKey, renew: renewApprove } = useIdempotencyKey();
  const { key: rejectKey, renew: renewReject } = useIdempotencyKey();
  const { run: runRelease, pending: releasing } = useServerAction(releaseWithdrawalHold);

  const done = useCallback(
    (message: string) => {
      if (nextHref) router.push(nextHref);
      else say(message);
    },
    [nextHref, router],
  );

  const approve = useStepUpForm(
    useCallback((v: Confirmed) => typedFirst(v.confirm, amountCents, () => approveWithdrawal(id, v.reason, approveKey)), [id, amountCents, approveKey]),
    { reason: "", confirm: "" },
    {
      onSuccess: useCallback(
        (w: WithdrawalAdmin) => {
          renewApprove();
          done(`Approved. ${formatCents(w.quote.receiveCents)} is on its way to the investor.`);
        },
        [renewApprove, done],
      ),
    },
  );

  const reject = useDialogForm(
    useCallback((v: Reason) => rejectWithdrawal(id, v.reason, rejectKey), [id, rejectKey]),
    { reason: "" },
    {
      onSuccess: useCallback(
        (w: WithdrawalAdmin) => {
          renewReject();
          done(`Rejected. ${formatCents(w.quote.amountCents)} is back in the investor's Available, and they've been told why.`);
        },
        [renewReject, done],
      ),
    },
  );

  const hold = useDialogForm(
    useCallback((v: { note: string }) => holdWithdrawal(id, v.note), [id]),
    { note: "" },
    { onSuccess: useCallback(() => say("On hold. The investor still sees it as pending."), []) },
  );

  const release = useCallback(async () => {
    say(null);
    setReleaseError(null);
    const res = await runRelease(id);
    if (!res.ok) {
      setReleaseError(res.error.message);
      return;
    }
    say("Taken off hold. It's waiting for review again.");
    router.refresh();
  }, [runRelease, id, router]);

  /** Opening a dialog clears the last message; a money dialog also starts a new attempt (a new key). */
  const fresh = <F extends { open: () => void }>(form: F, renew?: () => void): F => ({
    ...form,
    open: () => {
      say(null);
      setReleaseError(null);
      renew?.();
      form.open();
    },
  });

  return {
    notice,
    approve: fresh(approve, renewApprove),
    reject: fresh(reject, renewReject),
    hold: fresh(hold),
    release,
    releasing,
    releaseError,
  };
}

/**
 * "Approve selected" on the queue (A90): only withdrawals without any
 * warning can be chosen, up to 50, with one code and the total typed again.
 */
export function useWithdrawalBatch(eligible: { id: string; amountCents: number }[]) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [results, setResults] = useState<BatchResult[] | null>(null);
  const { key, renew } = useIdempotencyKey();
  const ids = useMemo(() => eligible.map((w) => w.id), [eligible]);
  // After a refresh, a withdrawal someone else decided is no longer listed: only listed ones count.
  const selected = useMemo(() => chosen.filter((id) => ids.includes(id)), [chosen, ids]);
  const totalCents = eligible.filter((w) => selected.includes(w.id)).reduce((sum, w) => sum + w.amountCents, 0);

  const form = useStepUpForm(
    useCallback((v: Confirmed) => typedFirst(v.confirm, totalCents, () => approveWithdrawals(selected, v.reason, key)), [selected, totalCents, key]),
    { reason: "", confirm: "" },
    {
      onSuccess: useCallback(
        (r: BatchResult[]) => {
          renew();
          setResults(r);
          setChosen([]);
        },
        [renew],
      ),
    },
  );
  const { open } = form;
  const firstBatch = ids.slice(0, BATCH_MAX);
  const allChosen = firstBatch.length > 0 && firstBatch.every((id) => selected.includes(id));

  return {
    ...form,
    selected,
    /** What the chosen ones add up to: the amount to type again. */
    totalCents,
    isSelected: (id: string) => selected.includes(id),
    toggle: (id: string) => {
      setResults(null);
      setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= BATCH_MAX ? c : [...c, id]));
    },
    allChosen,
    toggleAll: () => {
      setResults(null);
      setChosen(allChosen ? [] : firstBatch);
    },
    notice: results ? batchSummary(results) : null,
    open: useCallback(() => {
      setResults(null);
      renew();
      open();
    }, [renew, open]),
  };
}
