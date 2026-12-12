"use client";

import { useCallback, useState } from "react";
import { recordExpense } from "@/actions/overview/overview";
import { useIdempotencyKey } from "@/hooks/shared/useIdempotencyKey";
import { useStepUpForm } from "@/hooks/shared/useStepUpForm";
import { emptyExpense } from "@/lib/overview/expense";
import { formatCents } from "@/lib/utils/format";
import type { ExpenseInput } from "@/types/overview";
import type { LedgerEntry } from "@/types/treasury";

/**
 * "Add expense" on the Overview: amount, category, where it was paid from,
 * the day and a reason, then a fresh code. One Idempotency-Key per attempt.
 * The Overview reads itself again from the live signal the API sends.
 */
export function useExpense(now: number) {
  const [notice, setNotice] = useState<string | null>(null);
  const { key, renew } = useIdempotencyKey();
  const form = useStepUpForm(
    useCallback((v: ExpenseInput) => recordExpense(v, key), [key]),
    emptyExpense(now),
    {
      onSuccess: useCallback(
        (e: LedgerEntry) => {
          renew();
          setNotice(`Recorded an expense of ${formatCents(e.amountCents)}. It's in the ledger and can be reversed from Treasury.`);
        },
        [renew],
      ),
    },
  );
  const open = form.open;
  return {
    notice,
    dismiss: useCallback(() => setNotice(null), []),
    form: {
      ...form,
      open: () => {
        setNotice(null);
        renew();
        open();
      },
    },
  };
}
