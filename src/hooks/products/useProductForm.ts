"use client";

import { useCallback, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { requestChange } from "@/actions/products/campaign";
import { createProduct, saveProduct, submitProduct, withdrawProduct } from "@/actions/products/manage";
import { useFileUpload } from "@/hooks/company/useProfileForm";
import { useDialogForm, useForm } from "@/hooks/shared/useForm";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { focusFirstInvalid, useToast } from "@/hooks/ui/useUi";
import { afterSave, missingForInput, productToInput, termsChanges, type ProductInput } from "@/lib/products/form";
import { acceptsSlotRate, MAX_IMAGES, roundPreview } from "@/lib/products/round";
import type { CampaignChange, Plan, ProductAdmin, RoundSlot } from "@/types/products";
import type { ApiError } from "@/types/shared";

/** A35: a new draft from its name, then on to its page to fill in the rest. */
export function useNewProduct() {
  const router = useRouter();
  const onSuccess = useCallback((p: ProductAdmin) => router.push(`/products/${encodeURIComponent(p.id)}`), [router]);
  return useForm(createProduct, { name: "" }, { onSuccess, refresh: false });
}

/** What happened to a request or a direct change, for the line under the buttons. */
export const changeOutcome = (data: CampaignChange) =>
  data.kind === "request" ? "Sent to an admin. You'll get an email when they decide." : "Done. The product shows the change now.";

/**
 * The toast for a save or a review that didn't go through: the one message,
 * or how many fields need fixing and the first of them.
 */
export function failureText(prefix: string, error: Pick<ApiError, "message" | "fields">) {
  const fields = Object.values(error.fields ?? {});
  if (!fields.length) return `${prefix} ${error.message}`;
  const count = fields.length === 1 ? "1 thing needs" : `${fields.length} things need`;
  return `${prefix} ${count} fixing: ${fields[0]}`;
}

/** Brings the first field with an error into view, after it has rendered. */
const showFirstError = () => setTimeout(() => focusFirstInvalid(), 50);

/**
 * The product's Details form (flow F5, A37, A38).
 *
 * While a draft every field saves directly. Once approved, Save keeps what
 * changes at once (description, image, documents, metrics, added risks); the
 * terms go to an admin as one `change_terms` request (A44), or apply at once
 * for an admin. `companyId` is set for an admin who isn't acting as the company.
 */
export function useProductForm(product: ProductAdmin, options: { companyId?: string } = {}) {
  const router = useRouter();
  const { companyId } = options;
  // Only an approved product is live; a draft or one in review saves every field (or nothing, in review).
  const live = product.reviewStatus === "approved";
  const form = useForm(
    useCallback((input: ProductInput) => saveProduct(product.id, input, { live, companyId }), [product.id, live, companyId]),
    productToInput(product),
  );
  const { setValue, values, setValues } = form;
  const image = useFileUpload("product_image");
  const document = useFileUpload("document");
  const [imageLimit, setImageLimit] = useState<string | null>(null);
  const [documentTitle, setDocumentTitle] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const pendingTerms = useMemo(() => (live ? termsChanges(values, product) : {}), [live, values, product]);
  /** What review still needs, from what is typed: it shrinks as the fields are filled in. */
  const missing = useMemo(() => (live ? {} : missingForInput(values)), [live, values]);
  const toast = useToast();
  const { show: showToast } = toast;

  const terms = useDialogForm(
    useCallback(
      (v: { reason: string }) => requestChange(product.id, { type: "change_terms", changes: termsChanges(values, product), reason: v.reason }, companyId),
      [product, values, companyId],
    ),
    { reason: "" },
    {
      onSuccess: useCallback(
        (data: CampaignChange) => {
          setNotice(changeOutcome(data));
          // A request leaves the product as it is, so the form goes back to what investors see.
          if (data.kind === "request") setValues(productToInput(product));
        },
        [product, setValues],
      ),
    },
  );

  const { run: runSubmit, pending: submitting } = useServerAction(submitProduct);
  const { run: runWithdraw, pending: withdrawing } = useServerAction(withdrawProduct);
  const [reviewErrors, setReviewErrors] = useState<Record<string, string>>({});
  const [reviewError, setReviewError] = useState<string | null>(null);

  const { submit: submitForm } = form;

  /** Save (A37), with a toast either way: a draft stays a draft until it is sent for review. */
  const save = useCallback(
    async (e?: FormEvent) => {
      setReviewErrors({});
      setReviewError(null);
      const res = await submitForm(e);
      if (res.ok) {
        setValues((v) => afterSave(v, res.data, live));
        showToast("success", live ? "Saved. Investors see the changes now." : "Saved as a draft.");
      } else {
        showToast("error", failureText("Not saved.", res.error));
        showFirstError();
      }
      return res;
    },
    [submitForm, showToast, live, setValues],
  );

  /** A38. Saves first, so what is sent is what is on screen. */
  const sendForReview = useCallback(async () => {
    setReviewErrors({});
    setReviewError(null);
    const saved = await submitForm();
    if (!saved.ok) {
      showToast("error", failureText("Not sent. It wasn't saved:", saved.error));
      showFirstError();
      return saved;
    }
    setValues(productToInput(saved.data));
    const res = await runSubmit(product.id, companyId);
    if (!res.ok) {
      if (res.error.fields && Object.keys(res.error.fields).length) setReviewErrors(res.error.fields);
      else setReviewError(res.error.message);
      showToast("error", failureText("Saved as a draft, but not sent for review.", res.error));
      showFirstError();
      return res;
    }
    showToast("success", "Sent for review. An admin will check it; it goes live once they approve.");
    router.refresh();
    return res;
  }, [submitForm, runSubmit, product.id, companyId, router, showToast, setValues]);

  const takeBack = useCallback(async () => {
    setReviewError(null);
    const res = await runWithdraw(product.id, companyId);
    if (res.ok) router.refresh();
    else setReviewError(res.error.message);
    return res;
  }, [runWithdraw, product.id, companyId, router]);

  /** Uploads the chosen files one by one, up to MAX_IMAGES in all; the first image is the cover. */
  const addImages = useCallback(
    async (files: FileList | File[] | null | undefined) => {
      const list = Array.from(files ?? []);
      const room = MAX_IMAGES - values.images.length;
      setImageLimit(list.length > room ? `Up to ${MAX_IMAGES} images. ${room > 0 ? `Only the first ${room} were added.` : "Remove one to add another."}` : null);
      let next = values.images;
      for (const file of list.slice(0, Math.max(0, room))) {
        const stored = await image.upload(file);
        if (!stored) break;
        next = [...next, { fileId: stored.id, url: stored.url }];
        setValue("images", next);
      }
    },
    [image, setValue, values.images],
  );

  const addDocument = useCallback(
    async (file: File | null | undefined) => {
      const stored = await document.upload(file);
      if (!stored) return;
      const title = documentTitle.trim() || stored.name.replace(/\.pdf$/i, "");
      setValue("documents", [...values.documents, { fileId: stored.id, title }]);
      setDocumentTitle("");
    },
    [document, documentTitle, setValue, values.documents],
  );

  return {
    ...form,
    submit: save,
    missing,
    toast: toast.toast,
    dismissToast: toast.dismiss,
    /** Errors from the form, then from sending for review, by field path. */
    fieldErrors: { ...reviewErrors, ...form.fieldErrors },
    live,
    set: <K extends keyof ProductInput>(key: K) => (value: ProductInput[K]) => setValue(key, value),
    togglePlan: (plan: Plan) => setValue("plans", values.plans.includes(plan) ? values.plans.filter((p) => p !== plan) : [...values.plans, plan]),
    /** A round's one plan. */
    setRoundPlan: (plan: Plan) => setValue("plans", [plan]),
    toggleSlot: (slot: RoundSlot) =>
      setValue("slotHours", values.slotHours.includes(slot) ? values.slotHours.filter((h) => h !== slot) : [...values.slotHours, slot].sort((a, b) => a - b)),
    /** Below -100% or above 1000% is never taken: a loss can't be bigger than what was put in. */
    setSlotRate: (slot: RoundSlot, rate: string) => {
      if (acceptsSlotRate(rate)) setValue("slotRates", { ...values.slotRates, [String(slot)]: rate });
    },
    /** A slot's range investors see, in x, and the reason they read at payout. */
    setSlotTerm: (slot: RoundSlot, key: "slotMinX" | "slotMaxX" | "slotReasons", value: string) => setValue(key, { ...values[key], [String(slot)]: value }),
    /** Own money plus the target, what is paid back, and what $1,000 becomes. */
    roundPreview: roundPreview(values, values.plans, values.target),
    addRisk: () => setValue("risks", [...values.risks, { id: null, text: "" }]),
    setRisk: (index: number, text: string) => setValue("risks", values.risks.map((r, i) => (i === index ? { ...r, text } : r))),
    /** Only a risk not saved yet, or any risk on a draft. A saved risk on a live product is a request (useRiskRemoval). */
    dropRisk: (index: number) => setValue("risks", values.risks.filter((_, i) => i !== index)),
    images: values.images,
    addImages,
    removeImage: (index: number) => {
      setImageLimit(null);
      setValue("images", values.images.filter((_, i) => i !== index));
    },
    /** Moves an image to the front, where it is the cover. */
    makeCover: (index: number) => setValue("images", [values.images[index]!, ...values.images.filter((_, i) => i !== index)]),
    imageUploading: image.pending,
    imageError: image.error ?? imageLimit,
    documentTitle,
    setDocumentTitle,
    addDocument,
    removeDocument: (fileId: string) => setValue("documents", values.documents.filter((d) => d.fileId !== fileId)),
    documentUploading: document.pending,
    documentError: document.error,
    /** Gated fields this form changes on a live product, by path. */
    pendingTerms,
    terms,
    notice,
    sendForReview,
    submitting,
    takeBack,
    withdrawing,
    reviewError,
  };
}

/** Removing a saved risk from a live product: a `remove_risk` request (A44), so a company can't quietly hide one. */
export function useRiskRemoval(productId: string, companyId?: string) {
  const [riskId, setRiskId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const dialog = useDialogForm(
    useCallback((v: { reason: string }) => requestChange(productId, { type: "remove_risk", changes: { riskId }, reason: v.reason }, companyId), [productId, riskId, companyId]),
    { reason: "" },
    { onSuccess: useCallback((data: CampaignChange) => setNotice(changeOutcome(data)), []) },
  );
  const { open } = dialog;
  return {
    ...dialog,
    riskId,
    notice,
    ask: useCallback(
      (id: string) => {
        setRiskId(id);
        open();
      },
      [open],
    ),
  };
}
