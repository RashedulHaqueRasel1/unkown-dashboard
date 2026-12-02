"use client";

import { useCallback, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  addNote,
  adjustBalance,
  closeInvestor,
  editInvestor,
  endActAsSession,
  resetInvestorTwoFactor,
  sendPasswordReset,
  setInvestorFrozen,
  signOutDevice,
  startActingAsInvestor,
} from "@/actions/investors/investors";
import { useForm, useDialogForm } from "@/hooks/shared/useForm";
import { useIdempotencyKey } from "@/hooks/shared/useIdempotencyKey";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { useStepUpForm } from "@/hooks/shared/useStepUpForm";
import { editInput, emptyAdjust, signedCents, toInvestorChanges, type AdjustInput, type InvestorEditInput } from "@/lib/investors/form";
import type { ActAsLink, Adjustment, InvestorAdmin } from "@/types/investors";

type Reason = { reason: string };

/**
 * What an admin can do on an investor's page (flows F15, F15a): edit,
 * put on hold, close, help with sign-in, and act as the investor. Changes
 * that can't be undone ask for a code.
 * The page shows one success message: the latest one.
 */
export function useInvestorAdmin(investor: InvestorAdmin) {
  const router = useRouter();
  const { id } = investor;
  const [notice, say] = useState<string | null>(null);
  const [link, setLink] = useState<ActAsLink | null>(null);
  const frozen = investor.status === "frozen";

  const edit = useDialogForm(
    useCallback((v: InvestorEditInput) => editInvestor(id, toInvestorChanges(v, investor), v.reason), [id, investor]),
    editInput(investor),
    { onSuccess: useCallback(() => say("Saved. The investor sees the new details now."), []) },
  );

  const freeze = useStepUpForm(
    useCallback((v: Reason) => setInvestorFrozen(id, !frozen, v.reason), [id, frozen]),
    { reason: "" },
    {
      onSuccess: useCallback(
        () => say(frozen ? "Taken off hold. The investor can invest, deposit and withdraw again." : "On hold. Running investments keep paying out into Available."),
        [frozen],
      ),
    },
  );

  const close = useStepUpForm(
    useCallback((v: Reason) => closeInvestor(id, v.reason), [id]),
    { reason: "" },
    { onSuccess: useCallback(() => say("Account closed. Their records are kept."), []) },
  );

  const resetTwoFactor = useStepUpForm(
    useCallback((v: Reason) => resetInvestorTwoFactor(id, v.reason), [id]),
    { reason: "" },
    { onSuccess: useCallback(() => say("Two-step sign-in is off and the investor is signed out everywhere."), []) },
  );

  const actAs = useStepUpForm(
    useCallback((v: Reason) => startActingAsInvestor(id, v.reason), [id]),
    { reason: "" },
    { onSuccess: useCallback((l: ActAsLink) => setLink(l), []) },
  );

  const reset = useServerAction(sendPasswordReset);
  const { run: runReset } = reset;
  const [resetError, setResetError] = useState<string | null>(null);
  const passwordReset = useCallback(async () => {
    setResetError(null);
    const res = await runReset(id);
    if (res.ok) say("Sent. The investor gets the usual reset code.");
    else setResetError(res.error.message);
    return res;
  }, [runReset, id]);

  // Opening another dialog clears the last success message.
  const fresh = <F extends { open: () => void }>(form: F, before?: () => void): F => ({
    ...form,
    open: () => {
      say(null);
      before?.();
      form.open();
    },
  });

  return {
    notice,
    edit: fresh(edit),
    freeze: fresh(freeze),
    close: fresh(close),
    resetTwoFactor: fresh(resetTwoFactor),
    actAs: fresh(actAs, () => setLink(null)),
    /** The one-time link from A80, shown until it is used or dismissed. */
    link,
    dismissLink: useCallback(() => {
      setLink(null);
      router.refresh();
    }, [router]),
    passwordReset,
    sendingReset: reset.pending,
    resetError,
  };
}

/**
 * A93: add to or take from Available, typed twice, with a code. One
 * Idempotency-Key per attempt, so a retry after a timeout never adjusts twice.
 */
export function useAdjustBalance(investorId: string, availableCents: number) {
  const [notice, say] = useState<string | null>(null);
  const { key, renew } = useIdempotencyKey();
  const form = useStepUpForm(
    useCallback((v: AdjustInput) => adjustBalance(investorId, v, availableCents, key), [investorId, availableCents, key]),
    emptyAdjust(),
    {
      onSuccess: useCallback(
        (a: Adjustment) => {
          renew();
          say(`Adjusted Available by ${signedCents(a.amountCents)}. The investor's history shows it as "Adjustment".`);
        },
        [renew],
      ),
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
    }, [renew, open]),
  };
}

/** A73: sign the investor out of one device. */
export function useDevices(investorId: string) {
  const router = useRouter();
  const { run } = useServerAction(signOutDevice);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const signOut = useCallback(
    async (deviceId: string, name: string) => {
      setBusy(deviceId);
      setError(null);
      setDone(null);
      const res = await run(investorId, deviceId);
      setBusy(null);
      if (res.ok) {
        setDone(`Signed out of ${name}.`);
        router.refresh();
      } else {
        setError(res.error.message);
      }
      return res;
    },
    [run, investorId, router],
  );

  return { signOut, busy, error, done };
}

/** A82: end an act-as session that is still open. */
export function useActAsSessions() {
  const router = useRouter();
  const { run } = useServerAction(endActAsSession);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const end = useCallback(
    async (sessionId: string) => {
      setBusy(sessionId);
      setError(null);
      const res = await run(sessionId);
      setBusy(null);
      if (res.ok) router.refresh();
      else setError(res.error.message);
      return res;
    },
    [run, router],
  );

  return { end, busy, error };
}

/** A74: add a note; it shows at the top of the list. */
export function useNotes(investorId: string) {
  const action = useCallback((v: { body: string }) => addNote(investorId, v.body), [investorId]);
  const initial = useMemo(() => ({ body: "" }), []);
  const form = useForm(action, initial);
  const { submit: send, reset } = form;
  return {
    ...form,
    submit: useCallback(
      async (e?: FormEvent) => {
        const res = await send(e);
        if (res.ok) reset();
        return res;
      },
      [send, reset],
    ),
  };
}
