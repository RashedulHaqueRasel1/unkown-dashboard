"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { approveRequest, cancelRequest, closeCampaign, pauseCampaign, rejectRequest, resumeCampaign } from "@/actions/products/campaign";
import { approveProduct, requestProductChanges } from "@/actions/products/manage";
import { reviewProblems } from "@/lib/products/form";
import { fieldLabel } from "@/lib/products/labels";
import { getCorrectionPreview } from "@/actions/sales/sales";
import { changeOutcome } from "@/hooks/products/useProductForm";
import { useDialogForm } from "@/hooks/shared/useForm";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { useStepUpForm } from "@/hooks/shared/useStepUpForm";
import { fromZoneInput } from "@/lib/utils/time";
import type { CampaignChange, ChangeRequest, ProductAdmin } from "@/types/products";
import type { SettlementPreview } from "@/types/sales";

/**
 * The Campaign tab's actions (flow F6): pause at once, resume and close (a
 * request for an owner, at once for an admin), with the dialogs that ask for
 * a reason. Closing as an admin also asks for a fresh code and the product's
 * name. `companyId` is set for an admin who isn't acting as the company.
 */
export function useCampaign(product: Pick<ProductAdmin, "id" | "name">, options: { companyId?: string } = {}) {
  const { companyId } = options;
  const { id, name } = product;
  const [notice, setNotice] = useState<string | null>(null);
  const done = useCallback((data: CampaignChange | ProductAdmin) => setNotice("kind" in data ? changeOutcome(data) : "Paused. New investments stopped now."), []);

  const pause = useDialogForm(useCallback((v: { reason: string }) => pauseCampaign(id, v.reason, companyId), [id, companyId]), { reason: "" }, { onSuccess: done });
  const resume = useDialogForm(useCallback((v: { reason: string }) => resumeCampaign(id, v.reason, companyId), [id, companyId]), { reason: "" }, { onSuccess: done });
  const close = useStepUpForm(
    useCallback((v: { reason: string; confirmName: string }) => closeCampaign(id, { ...v, productName: name }, companyId), [id, name, companyId]),
    { reason: "", confirmName: "" },
    // Only an admin's close applies at once and needs the code; an owner's is a request, and the API never asks.
    { onSuccess: done },
  );

  return { pause, resume, close, notice };
}

/**
 * Deciding on requests (A47, A48) as an admin, or cancelling one's own
 * (A45) as a company. Approving changed terms or a close needs a fresh code.
 */
export function useRequestDecisions() {
  const router = useRouter();
  const [request, setRequest] = useState<ChangeRequest | null>(null);
  const [error, setError] = useState<string | null>(null);
  // A correction moves money, so the admin sees who was under- or overpaid before approving (A56).
  const [settlement, setSettlement] = useState<{ requestId: string; preview: SettlementPreview | null; error: string | null } | null>(null);
  const { run: runPreview, pending: previewing } = useServerAction(getCorrectionPreview);

  const approve = useStepUpForm(
    useCallback((v: { reason: string }) => (request ? approveRequest(request.id, { type: request.type, reason: v.reason }) : Promise.resolve(noRequest)), [request]),
    { reason: "" },
  );
  const reject = useDialogForm(
    useCallback((v: { reason: string }) => (request ? rejectRequest(request.id, v.reason) : Promise.resolve(noRequest)), [request]),
    { reason: "" },
  );

  const { run: runCancel, pending: cancelling } = useServerAction(cancelRequest);
  const cancel = useCallback(
    async (requestId: string) => {
      setError(null);
      const res = await runCancel(requestId);
      if (res.ok) router.refresh();
      else setError(res.error.message);
      return res;
    },
    [runCancel, router],
  );

  const { open: openApprove } = approve;
  const { open: openReject } = reject;
  return {
    request,
    approve,
    reject,
    startApprove: useCallback(
      async (r: ChangeRequest) => {
        setRequest(r);
        openApprove();
        if (r.type !== "correction") return setSettlement(null);
        setSettlement({ requestId: r.id, preview: null, error: null });
        const res = await runPreview(r.id);
        setSettlement({ requestId: r.id, preview: res.ok ? res.data : null, error: res.ok ? null : res.error.message });
      },
      [openApprove, runPreview],
    ),
    /** The A56 preview for the correction being approved. */
    settlement: settlement && request && settlement.requestId === request.id ? settlement : null,
    previewing,
    startReject: useCallback(
      (r: ChangeRequest) => {
        setRequest(r);
        openReject();
      },
      [openReject],
    ),
    cancel,
    cancelling,
    error,
  };
}

const noRequest = { ok: false as const, error: { code: "not_found", message: "Choose a request first." } };

/** An admin's review of a product (A40, A41): approve, or send it back with comments by field. */
export function useProductReview(productId: string) {
  const approve = useDialogForm(
    useCallback(
      (v: { startsAt: string; reason: string }) => {
        const startsAt = v.startsAt.trim() ? fromZoneInput(v.startsAt) : null;
        if (v.startsAt.trim() && !startsAt) return Promise.resolve({ ok: false as const, error: { code: "validation_failed", message: "Choose a date and time.", fields: { startsAt: "Choose a date and time." } } });
        return approveProduct(productId, { startsAt, reason: v.reason });
      },
      [productId],
    ),
    { startsAt: "", reason: "" },
  );

  const changes = useDialogForm(
    useCallback((v: { comments: { field: string; message: string }[] }) => requestProductChanges(productId, v.comments.map((c) => ({ field: c.field || null, message: c.message }))), [productId]),
    { comments: [{ field: "", message: "" }] },
  );
  const { values, setValue } = changes;

  return {
    approve,
    /** What the API said is missing from the product when approving: shown as a list in the dialog. */
    approveProblems: reviewProblems(approve.fieldErrors, fieldLabel),
    changes,
    addComment: () => setValue("comments", [...values.comments, { field: "", message: "" }]),
    setComment: (index: number, part: "field" | "message", value: string) =>
      setValue(
        "comments",
        values.comments.map((c, i) => (i === index ? { ...c, [part]: value } : c)),
      ),
    dropComment: (index: number) => setValue("comments", values.comments.filter((_, i) => i !== index)),
  };
}
