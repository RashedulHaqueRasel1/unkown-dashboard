"use client";

import { useCallback } from "react";
import { approveApplication, markApplicationDuplicate, rejectApplication, requestApplicationInfo, type ApproveInput } from "@/actions/applications/decisions";
import { useDialogForm } from "@/hooks/shared/useForm";
import type { Application } from "@/types/companies";

/**
 * The four decisions on a company application (flow F2), each in its own
 * dialog: approve (owner's email and name filled in from the contact), ask
 * for more information, reject with a reason the company sees, or close as a
 * duplicate.
 */
export function useApplicationDecisions(application: Pick<Application, "id" | "contact">, firstDuplicateId: string | null) {
  const { id, contact } = application;

  const approve = useDialogForm(
    useCallback((v: ApproveInput) => approveApplication(id, v), [id]),
    { ownerEmail: contact.email, ownerName: contact.fullName, reason: "" },
  );
  const askInfo = useDialogForm(
    useCallback((v: { message: string }) => requestApplicationInfo(id, v.message), [id]),
    { message: "" },
  );
  const reject = useDialogForm(
    useCallback((v: { reason: string }) => rejectApplication(id, v.reason), [id]),
    { reason: "" },
  );
  const duplicate = useDialogForm(
    useCallback((v: { duplicateOfId: string }) => markApplicationDuplicate(id, v.duplicateOfId), [id]),
    { duplicateOfId: firstDuplicateId ?? "" },
  );

  return { approve, askInfo, reject, duplicate };
}
