"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { requestChange } from "@/actions/products/campaign";
import { createProduct, saveProduct, submitProduct, withdrawProduct } from "@/actions/products/manage";
import { useFileUpload } from "@/hooks/company/useProfileForm";
import { useDialogForm, useForm } from "@/hooks/shared/useForm";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { productToInput, termsChanges, type ProductInput } from "@/lib/products/form";
import type { CampaignChange, Plan, ProductAdmin } from "@/types/products";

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
  const [imagePreview, setImagePreview] = useState<string | null>(product.imageUrl);
  const [documentTitle, setDocumentTitle] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  const pendingTerms = useMemo(() => (live ? termsChanges(values, product) : {}), [live, values, product]);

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

  /** A38. Saves first when something changed, so what is sent is what is on screen. */
  const sendForReview = useCallback(async () => {
    setReviewErrors({});
    setReviewError(null);
    const saved = await form.submit();
    if (!saved.ok) return saved;
    const res = await runSubmit(product.id, companyId);
    if (!res.ok) {
      if (res.error.fields && Object.keys(res.error.fields).length) setReviewErrors(res.error.fields);
      else setReviewError(res.error.message);
      return res;
    }
    router.refresh();
    return res;
  }, [form, runSubmit, product.id, companyId, router]);

  const takeBack = useCallback(async () => {
    setReviewError(null);
    const res = await runWithdraw(product.id, companyId);
    if (res.ok) router.refresh();
    else setReviewError(res.error.message);
    return res;
  }, [runWithdraw, product.id, companyId, router]);

  const changeImage = useCallback(
    async (file: File | null | undefined) => {
      const stored = await image.upload(file);
      if (!stored) return;
      setValue("imageFileId", stored.id);
      setImagePreview(stored.url);
    },
    [image, setValue],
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
    /** Errors from the form, then from sending for review, by field path. */
    fieldErrors: { ...reviewErrors, ...form.fieldErrors },
    live,
    set: <K extends keyof ProductInput>(key: K) => (value: ProductInput[K]) => setValue(key, value),
    togglePlan: (plan: Plan) => setValue("plans", values.plans.includes(plan) ? values.plans.filter((p) => p !== plan) : [...values.plans, plan]),
    addRisk: () => setValue("risks", [...values.risks, { id: null, text: "" }]),
    setRisk: (index: number, text: string) => setValue("risks", values.risks.map((r, i) => (i === index ? { ...r, text } : r))),
    /** Only a risk not saved yet, or any risk on a draft. A saved risk on a live product is a request (useRiskRemoval). */
    dropRisk: (index: number) => setValue("risks", values.risks.filter((_, i) => i !== index)),
    imagePreview,
    changeImage,
    removeImage: () => {
      setValue("imageFileId", null);
      setImagePreview(null);
    },
    imageUploading: image.pending,
    imageError: image.error,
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
