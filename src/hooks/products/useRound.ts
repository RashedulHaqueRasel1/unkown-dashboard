"use client";

import { useCallback, useState } from "react";
import { recordRoundMoney } from "@/actions/products/round";
import { useIdempotencyKey } from "@/hooks/shared/useIdempotencyKey";
import { useStepUpForm } from "@/hooks/shared/useStepUpForm";
import { emptyRoundMoney, ROUND_MONEY, type RoundMoneyInput, type RoundMoneyKind } from "@/lib/products/round";

/**
 * "Send round money to the company" or "Record money paid back" on a funding
 * round (A125, A126), with a reason and a fresh code. One key per attempt,
 * kept through the code step, so a retry never records the money twice.
 */
export function useRoundMoney(productId: string, kind: RoundMoneyKind, now: number) {
  const [notice, say] = useState<string | null>(null);
  const { key, renew } = useIdempotencyKey();
  const form = useStepUpForm(
    useCallback((v: RoundMoneyInput) => recordRoundMoney(productId, kind, v, key, now), [productId, kind, key, now]),
    emptyRoundMoney(now),
    {
      onSuccess: useCallback(() => {
        renew();
        say(ROUND_MONEY[kind].done);
      }, [renew, kind]),
    },
  );
  const { open } = form;
  return {
    ...form,
    notice,
    open: useCallback(() => {
      say(null);
      renew();
      open();
    }, [open, renew]),
  };
}
