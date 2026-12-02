"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { approveKyc, rejectKyc, revokeKyc } from "@/actions/investors/kyc";
import { useDialogForm } from "@/hooks/shared/useForm";
import { useStepUpForm } from "@/hooks/shared/useStepUpForm";
import { emptyReject, type RejectInput } from "@/lib/investors/form";
import type { RejectReason } from "@/types/investors";

/**
 * Deciding an identity check (flow F11): approve, reject with a reason the
 * investor reads, or revoke an approval found false later. From the queue,
 * a decision moves on to the next check (`nextHref`).
 */
export function useKycDecision(investorId: string, { reasons, nextHref }: { reasons: RejectReason[]; nextHref?: string | null }) {
  const router = useRouter();
  const [notice, say] = useState<string | null>(null);

  const done = useCallback(
    (message: string) => {
      if (nextHref) router.push(nextHref);
      else say(message);
    },
    [nextHref, router],
  );

  const approve = useDialogForm(
    useCallback((v: { reason: string }) => approveKyc(investorId, v.reason), [investorId]),
    { reason: "" },
    { onSuccess: useCallback(() => done("Approved. The investor is told they can invest now."), [done]) },
  );

  const reject = useDialogForm(
    useCallback((v: RejectInput) => rejectKyc(investorId, v), [investorId]),
    emptyReject(),
    { onSuccess: useCallback(() => done("Rejected. The investor sees the reason and redoes only that step."), [done]) },
  );
  const { values, setValue } = reject;

  const revoke = useStepUpForm(
    useCallback((v: { reason: string }) => revokeKyc(investorId, v.reason), [investorId]),
    { reason: "" },
    { onSuccess: useCallback(() => say("Approval taken back. The account is on hold; the investor isn't told."), []) },
  );

  const chosen = reasons.find((r) => r.code === values.reasonCode) ?? null;

  return {
    notice,
    approve: {
      ...approve,
      open: () => {
        say(null);
        approve.open();
      },
    },
    reject: {
      ...reject,
      open: () => {
        say(null);
        reject.open();
      },
      /** The listed reason chosen, to show the investor's words and the step. */
      chosen,
      custom: values.reasonCode === "custom",
      chooseReason: (code: string) => {
        setValue("reasonCode", code);
        if (code !== "custom") setValue("redoStep", "");
      },
    },
    revoke: {
      ...revoke,
      open: () => {
        say(null);
        revoke.open();
      },
    },
  };
}
