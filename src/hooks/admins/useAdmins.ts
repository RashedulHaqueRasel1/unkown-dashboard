"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { inviteAdmin, resetStaffTwoFactor, setAdminSuspended } from "@/actions/admins/admins";
import { useStepUpForm } from "@/hooks/shared/useStepUpForm";
import { statusDone } from "@/lib/admins/labels";
import type { AdminInvite, AdminInviteInput, StaffTarget } from "@/types/admins";
import type { ActionResult } from "@/types/shared";

/**
 * The Admins screen (A10 to A13) and "Reset two-step sign-in" for company
 * users. One set of dialogs per screen: a row's button only says whose
 * account it is for, so each field id exists once on the page.
 */

type Reason = { reason: string };

const nobody = async (): Promise<ActionResult<never>> => ({ ok: false, error: { code: "not_found", message: "Choose whose account this is for.", status: 404 } });

/**
 * A13: turns off someone's two-step sign-in and signs them out, for an admin
 * or a company user who lost their authenticator. A screen with its own
 * success message passes `report`, so only one message shows at a time.
 */
export function useTwoFactorReset(report?: (message: string | null) => void) {
  const router = useRouter();
  const [target, setTarget] = useState<StaffTarget | null>(null);
  const [own, setOwn] = useState<string | null>(null);
  const say = report ?? setOwn;
  const form = useStepUpForm(
    useCallback((v: Reason) => (target ? resetStaffTwoFactor(target.id, v.reason) : nobody()), [target]),
    { reason: "" },
    {
      onSuccess: useCallback(() => {
        say(`${target?.name ?? "They"} must set up two-step sign-in again the next time they sign in.`);
        router.refresh();
      }, [target, router, say]),
    },
  );
  const { open } = form;
  return {
    target,
    notice: own,
    form,
    openFor: useCallback(
      (who: StaffTarget) => {
        say(null);
        setTarget(who);
        open();
      },
      [open, say],
    ),
  };
}

/** The whole Admins screen: invite (A11), suspend or reactivate (A12), reset two-step sign-in (A13). */
export function useAdmins() {
  const router = useRouter();
  const [notice, say] = useState<string | null>(null);
  const reset = useTwoFactorReset(say);
  const [target, setTarget] = useState<StaffTarget | null>(null);
  const suspending = target?.status !== "suspended";

  const invite = useStepUpForm(
    inviteAdmin,
    { email: "", name: "" } as AdminInviteInput,
    {
      onSuccess: useCallback(
        (sent: AdminInvite) => {
          say(`Invite sent to ${sent.email}. It lasts 7 days.`);
          router.refresh();
        },
        [router],
      ),
    },
  );

  const status = useStepUpForm(
    useCallback((v: Reason) => (target ? setAdminSuspended(target.id, suspending, v.reason) : nobody()), [target, suspending]),
    { reason: "" },
    {
      onSuccess: useCallback(() => {
        if (target) say(statusDone(target.name, suspending));
        router.refresh();
      }, [target, suspending, router]),
    },
  );

  const { open: openInvite } = invite;
  const { open: openStatus } = status;
  const { openFor: openReset } = reset;

  return {
    /** The last thing that worked, from any of the three. */
    notice,
    invite: {
      ...invite,
      open: useCallback(() => {
        say(null);
        openInvite();
      }, [openInvite]),
    },
    target,
    /** True when the status dialog suspends; false when it lets them back in. */
    suspending,
    status,
    changeStatus: useCallback(
      (who: StaffTarget) => {
        say(null);
        setTarget(who);
        openStatus();
      },
      [openStatus],
    ),
    reset,
    resetFor: openReset,
  };
}
