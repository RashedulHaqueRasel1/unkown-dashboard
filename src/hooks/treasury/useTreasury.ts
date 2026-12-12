"use client";

import { useCallback, useState } from "react";
import { moveReserve, recordCompanyReceived, recordCompanySent, reverseEntry } from "@/actions/treasury/treasury";
import { useIdempotencyKey } from "@/hooks/shared/useIdempotencyKey";
import { useStepUpForm } from "@/hooks/shared/useStepUpForm";
import { emptyReceived, emptyReserve, emptySent, type ReceivedInput, type ReserveInput, type SentInput } from "@/lib/treasury/form";
import { RESERVE_MOVES } from "@/lib/treasury/labels";
import { formatCents } from "@/lib/utils/format";
import type { LedgerEntry, ReserveMoveKind } from "@/types/treasury";

/**
 * Recording money moved by hand (flow F19). Every form asks for a fresh
 * code; the ones that record money keep one Idempotency-Key per attempt
 * through the code step, so a retry never records it twice.
 */

/** Opening starts a new attempt: a new key and no old message. */
function useFresh(say: (m: string | null) => void, renew?: () => void) {
  return useCallback(
    <F extends { open: () => void }>(form: F): F => ({
      ...form,
      open: () => {
        say(null);
        renew?.();
        form.open();
      },
    }),
    [say, renew],
  );
}

/** "Add to reserve", "Take out of reserve" and "Move revenue" (A117 to A119). */
export function useReserveMove(kind: ReserveMoveKind, byTx = false) {
  const [notice, say] = useState<string | null>(null);
  const { key, renew } = useIdempotencyKey();
  const form = useStepUpForm(
    useCallback((v: ReserveInput) => moveReserve(kind, v, key, byTx), [kind, key, byTx]),
    emptyReserve(),
    {
      onSuccess: useCallback(
        (e: LedgerEntry) => {
          renew();
          say(`${RESERVE_MOVES[kind].done} ${formatCents(e.amountCents)} is in the ledger.`);
        },
        [renew, kind],
      ),
    },
  );
  const fresh = useFresh(say, renew);
  return { notice, form: fresh(form) };
}

/** A company's Funding tab: record money sent to it (A121) and profit share received from it (A122). */
export function useCompanyFunding(companyId: string, now: number) {
  const [notice, say] = useState<string | null>(null);
  const { key: sentKey, renew: renewSent } = useIdempotencyKey();
  const { key: receivedKey, renew: renewReceived } = useIdempotencyKey();

  const sent = useStepUpForm(
    useCallback((v: SentInput) => recordCompanySent(companyId, v, sentKey), [companyId, sentKey]),
    emptySent(now),
    {
      onSuccess: useCallback(
        (e: LedgerEntry) => {
          renewSent();
          say(`Recorded ${formatCents(e.amountCents)} sent from the reserve fund.`);
        },
        [renewSent],
      ),
    },
  );

  const received = useStepUpForm(
    useCallback((v: ReceivedInput) => recordCompanyReceived(companyId, v, receivedKey), [companyId, receivedKey]),
    emptyReceived(now),
    {
      onSuccess: useCallback(
        (e: LedgerEntry) => {
          renewReceived();
          say(`Recorded ${formatCents(e.amountCents)} received into the reserve fund.`);
        },
        [renewReceived],
      ),
    },
  );

  const freshSent = useFresh(say, renewSent);
  const freshReceived = useFresh(say, renewReceived);
  return { notice, sent: freshSent(sent), received: freshReceived(received) };
}

/** "Reverse" on a ledger entry made by hand (A123): an opposite entry, nothing deleted. */
export function useEntryReverse(entryId: string) {
  const [notice, say] = useState<string | null>(null);
  const form = useStepUpForm(
    useCallback((v: { reason: string }) => reverseEntry(entryId, v.reason), [entryId]),
    { reason: "" },
    { onSuccess: useCallback((e: LedgerEntry) => say(`Reversed with an opposite entry of ${formatCents(e.amountCents)}.`), []) },
  );
  const fresh = useFresh(say);
  return { notice, form: fresh(form) };
}
