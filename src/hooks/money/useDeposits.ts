"use client";

import { useCallback, useState } from "react";
import { findDepositByRef, matchDeposit, reverseDeposit } from "@/actions/money/deposits";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { useIdempotencyKey } from "@/hooks/shared/useIdempotencyKey";
import { useStepUpForm } from "@/hooks/shared/useStepUpForm";
import { emptyMatch, type MatchInput } from "@/lib/money/form";
import { formatCents } from "@/lib/utils/format";
import type { DepositAdmin, DepositLookup } from "@/types/money";

/**
 * Fixing a deposit by hand (flow F12): match coins to an investor (A85) or
 * take back one credited by mistake (A86). Both ask for a code; each attempt
 * keeps one Idempotency-Key through the code step, so a retry never credits
 * or reverses twice.
 */
export function useDepositActions({ id, match: prefill }: { id?: string; match?: Partial<MatchInput> } = {}) {
  const [notice, say] = useState<string | null>(null);
  const { key: matchKey, renew: renewMatch } = useIdempotencyKey();
  const { key: reverseKey, renew: renewReverse } = useIdempotencyKey();

  const match = useStepUpForm(
    useCallback((v: MatchInput) => matchDeposit(v, matchKey), [matchKey]),
    emptyMatch(prefill),
    {
      onSuccess: useCallback(
        (d: DepositAdmin) => {
          renewMatch();
          say(`Credited ${formatCents(d.amountCents)} to ${d.investor?.name ?? "the investor"} (${d.reference}). They're told as for any deposit.`);
        },
        [renewMatch],
      ),
    },
  );

  const reverse = useStepUpForm(
    useCallback((v: { reason: string }) => reverseDeposit(id ?? "", v.reason, reverseKey), [id, reverseKey]),
    { reason: "" },
    {
      onSuccess: useCallback(
        (d: DepositAdmin) => {
          renewReverse();
          say(`Reversed. ${formatCents(d.amountCents)} was taken back out of the investor's Available.`);
        },
        [renewReverse],
      ),
    },
  );

  const { open: openMatch } = match;
  const { open: openReverse } = reverse;

  return {
    notice,
    match: {
      ...match,
      open: useCallback(() => {
        say(null);
        renewMatch();
        openMatch();
      }, [renewMatch, openMatch]),
    },
    reverse: {
      ...reverse,
      open: useCallback(() => {
        say(null);
        renewReverse();
        openReverse();
      }, [renewReverse, openReverse]),
    },
  };
}

/**
 * "Find by reference" on Deposits: the code an investor reads out
 * ("482U 1j3A 62") gives their deposit, the last TXID they submitted and
 * anyone else on the same address, amount and time.
 */
export function useDepositLookup() {
  const [text, setText] = useState("");
  const [found, setFound] = useState<DepositLookup | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { run, pending } = useServerAction(findDepositByRef);

  async function find(e?: { preventDefault: () => void }) {
    e?.preventDefault();
    setError(null);
    const res = await run(text);
    if (!res.ok) {
      setFound(null);
      setError(res.error.fields?.ref ?? res.error.message);
      return;
    }
    setFound(res.data);
  }

  return { text, setText, found, error, pending, find, clear: () => (setFound(null), setError(null), setText("")) };
}
