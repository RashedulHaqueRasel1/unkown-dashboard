"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { approveKycNow, fakeDeposit, generateSales, matureNow, payOutNow } from "@/actions/investments/test-controls";
import { useDialogForm } from "@/hooks/shared/useForm";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { emptyFakeDeposit, emptyGenerateSales, type FakeDepositInput, type GenerateSalesInput, type PayOutNowInput } from "@/lib/investments/form";
import { formatCents, parseDollarsToCents } from "@/lib/utils/format";
import type { TestTarget } from "@/types/investments";
import type { ActionResult } from "@/types/shared";

/**
 * The test buttons on an investment, an investor or a product (flow F18).
 * They only show in a test environment; the API refuses them anywhere else.
 * Each says what it did, then the screen refreshes to show it.
 */
export function useTestControls({ id }: TestTarget) {
  const router = useRouter();
  const [notice, say] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mature = useServerAction(matureNow);
  const approve = useServerAction(approveKycNow);

  const press = useCallback(
    async (run: (id: string) => Promise<ActionResult<null>>, done: string) => {
      say(null);
      setError(null);
      const res = await run(id);
      if (!res.ok) {
        setError(res.error.message);
        return;
      }
      say(done);
      router.refresh();
    },
    [id, router],
  );

  const payOut = useDialogForm(
    useCallback((v: PayOutNowInput) => payOutNow(id, v), [id]),
    { endUnitValue: "" },
    { onSuccess: useCallback(() => say("Paid out now. The investor's wallet and the ledger show it."), []) },
  );

  const deposit = useDialogForm(
    useCallback((v: FakeDepositInput) => fakeDeposit(id, v), [id]),
    emptyFakeDeposit(),
    {
      onSuccess: useCallback(() => say("Fake deposit made. It shows as pending, then completed within 30 seconds."), []),
    },
  );

  const sales = useDialogForm(
    useCallback((v: GenerateSalesInput) => generateSales(id, v), [id]),
    emptyGenerateSales(),
    { onSuccess: useCallback(() => say("Sample sales data made for the missing periods."), []) },
  );

  const fresh = <F extends { open: () => void }>(form: F): F => ({
    ...form,
    open: () => {
      say(null);
      setError(null);
      form.open();
    },
  });

  return {
    notice,
    error,
    matureNow: useCallback(() => press(mature.run, "Matured now. The normal payout rule runs; refresh in a moment if it's still calculating."), [press, mature.run]),
    maturing: mature.pending,
    approveKyc: useCallback(() => press(approve.run, "Identity check approved, without photos."), [press, approve.run]),
    approving: approve.pending,
    payOut: fresh(payOut),
    deposit: fresh(deposit),
    /** "$1,000.00" while the amount reads as money, for the dialog's button. */
    depositAmount: (() => {
      const cents = parseDollarsToCents(deposit.values.amount);
      return cents && cents > 0 ? formatCents(cents) : null;
    })(),
    sales: fresh(sales),
  };
}
