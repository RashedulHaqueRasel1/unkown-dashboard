"use client";

import { useCallback, useState } from "react";
import { useInboxBadge } from "@/hooks/dashboard/useInbox";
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
  const { reload } = useInboxBadge();
  const [notice, say] = useState<string | null>(null);

  // A decision empties a queue slot, so the menu's counts drop at once.
  const done = useCallback(
    (message: string) => {
      reload();
      if (nextHref) router.push(nextHref);
      else say(message);
    },
    [nextHref, router, reload],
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

/**
 * The photo viewer on a review screen: which photo is open (or none), turned
 * by quarter turns and zoomed in or not. Opening another photo starts it
 * upright and fitted again.
 */
export function usePhotoViewer(count: number) {
  const [open, setOpen] = useState<number | null>(null);
  const [turns, setTurns] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  const show = useCallback(
    (index: number | null) => {
      setOpen(index === null || count === 0 ? null : ((index % count) + count) % count);
      setTurns(0);
      setZoomed(false);
    },
    [count],
  );

  return {
    open,
    rotation: turns * 90,
    zoomed,
    show,
    close: () => show(null),
    next: () => open !== null && show(open + 1),
    previous: () => open !== null && show(open - 1),
    rotate: () => setTurns((t) => (t + 1) % 4),
    toggleZoom: () => setZoomed((z) => !z),
  };
}

/** The by-eye checklist: ticks help the reviewer keep their place and never block a decision. */
export function useEyeChecks(keys: string[]) {
  const [ticked, setTicked] = useState<ReadonlySet<string>>(() => new Set());
  const done = keys.filter((k) => ticked.has(k)).length;
  return {
    isTicked: (key: string) => ticked.has(key),
    toggle: (key: string) =>
      setTicked((current) => {
        const next = new Set(current);
        if (next.has(key)) next.delete(key);
        else next.add(key);
        return next;
      }),
    done,
    total: keys.length,
  };
}
