"use client";

import type { ReactNode } from "react";
import { useProductForm, useRiskRemoval } from "@/hooks/products/useProductForm";
import { COMPANY_CATEGORIES } from "@/lib/companies/labels";
import { fileHint } from "@/lib/companies/files";
import { commentsByField, DESCRIPTION_MAX, gatedValues, missingForReview, type ProductInput } from "@/lib/products/form";
import { changeTermsLabel } from "@/lib/products/campaign";
import { fieldLabel, formatFieldValue, PLANS } from "@/lib/products/labels";
import { Button, Checkbox, Dialog, Field, FormError, Icon, Notice, Panel, Select, StatusBadge, TextArea, TextInput, errorProps } from "@/components/ui";
import type { ProductAdmin } from "@/types/products";

type Props = {
  product: ProductAdmin;
  /** Fields can change: off while in review, for an admin who isn't acting, or a suspended company. */
  editable: boolean;
  /** May send for review (owner, or an admin acting). */
  canSubmit: boolean;
  /** May ask to change terms or remove a risk on a live product. */
  canRequest: boolean;
  /** Whether this person's term changes apply at once (an admin). */
  direct: boolean;
  companyId?: string;
};

/**
 * A product's Details tab (flow F5): everything investors will see. Each
 * input shows its own error and, after a review, the admin's comment on it.
 */
export function ProductForm({ product, editable, canSubmit, canRequest, direct, companyId }: Props) {
  const form = useProductForm(product, { companyId });
  const removal = useRiskRemoval(product.id, companyId);
  const comments = commentsByField(product.reviewComments);
  const missing = form.live ? {} : missingForReview(product);
  const missingCount = Object.keys(missing).length;
  const gated = form.live;
  const termCount = Object.keys(form.pendingTerms).length;
  const draftLike = product.reviewStatus === "draft" || product.reviewStatus === "changes_requested";

  const input = (id: string, key: keyof ProductInput, path: string, extra: Partial<React.ComponentProps<"input">> = {}) => (
    <TextInput id={id} value={form.values[key] as string} onChange={(e) => form.set(key)(e.target.value as never)} {...errorProps(id, form.fieldErrors[path])} {...extra} />
  );

  return (
    <>
      <form onSubmit={form.submit} noValidate className="flex flex-col gap-6">
        {form.error && <FormError>{form.error}</FormError>}
        {form.reviewError && <FormError>{form.reviewError}</FormError>}
        {/* After "Send for review" the page shows it waiting instead. */}
        {form.saved && product.reviewStatus !== "in_review" && <Notice tone="success">{form.live ? "Saved. Investors see the changes now." : "Saved."}</Notice>}
        {(form.notice || removal.notice) && <Notice tone="success">{form.notice ?? removal.notice}</Notice>}
        {comments[""] && (
          <Notice tone="caution">
            <span className="font-semibold">An admin asked for changes.</span> {comments[""]}
          </Notice>
        )}
        {product.reviewStatus === "in_review" && canSubmit && <Notice tone="info">Waiting for an admin to review. Take it back to draft to change anything.</Notice>}
        {draftLike && missingCount > 0 && editable && (
          <Notice tone="caution">
            <span className="font-semibold">
              {missingCount} {missingCount === 1 ? "thing" : "things"} to add before sending for review:
            </span>
            <ul className="mt-2 list-disc space-y-0.5 pl-5">
              {Object.entries(missing).map(([path, message]) => (
                <li key={path}>{message}</li>
              ))}
            </ul>
          </Notice>
        )}

        <fieldset disabled={!editable} className="flex flex-col gap-6">
          <Panel title="Basics" actions={gated ? <StatusBadge tone="neutral">Name and category need approval</StatusBadge> : undefined}>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <ProductField id="product-name" error={form.fieldErrors["name"]} comment={comments["name"]} label="Name">
                {input("product-name", "name", "name")}
              </ProductField>
              <ProductField id="product-category" error={form.fieldErrors["category"]} comment={comments["category"]} label="Category (optional)">
                <Select id="product-category" value={form.values.category} onChange={(e) => form.set("category")(e.target.value)}>
                  <option value="">Not set</option>
                  {COMPANY_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </Select>
              </ProductField>
              <ProductField
                id="product-description"
                error={form.fieldErrors["description"]}
                comment={comments["description"]}
                label="Description"
                className="md:col-span-2"
                hint={`${form.values.description.length.toLocaleString("en-US")} of ${DESCRIPTION_MAX.toLocaleString("en-US")} characters.`}
              >
                <TextArea
                  id="product-description"
                  rows={5}
                  value={form.values.description}
                  onChange={(e) => form.set("description")(e.target.value)}
                  {...errorProps("product-description", form.fieldErrors.description)}
                />
              </ProductField>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-5">
              <span className="flex h-24 w-36 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-ink-900/10 bg-sand-50">
                {form.imagePreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={form.imagePreview} alt={`${product.name} image`} className="size-full object-cover" />
                ) : (
                  <Icon name="layers" className="size-8 text-ink-400" />
                )}
              </span>
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap gap-2">
                  <label
                    className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border border-ink-900/20 px-5 text-sm font-semibold text-ink-900 hover:border-ink-900 ${!editable ? "pointer-events-none opacity-60" : ""}`}
                  >
                    {form.imageUploading ? "Uploading…" : form.imagePreview ? "Change image" : "Upload image"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      disabled={!editable || form.imageUploading}
                      onChange={(e) => {
                        void form.changeImage(e.target.files?.[0]);
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {form.imagePreview && editable && (
                    <Button tone="quiet" onClick={form.removeImage}>
                      Remove image
                    </Button>
                  )}
                </div>
                <p className="text-xs text-ink-500">{fileHint("product_image")}</p>
                {form.imageError && <p className="text-[13px] font-medium text-danger-700">{form.imageError}</p>}
              </div>
            </div>
          </Panel>

          <Panel title="Plans and terms" actions={gated ? <StatusBadge tone="neutral">Changes need approval</StatusBadge> : undefined}>
            <fieldset className="mb-5">
              <legend className="text-[13px] font-medium text-ink-900">Plans</legend>
              <div className="mt-1 flex flex-wrap gap-x-6">
                {PLANS.map((p) => (
                  <Checkbox key={p.value} label={p.label} hint={p.hint} checked={form.values.plans.includes(p.value)} onChange={() => form.togglePlan(p.value)} />
                ))}
              </div>
              {(form.fieldErrors.plans || comments.plans) && (
                <p className={`mt-1 text-[13px] font-medium ${form.fieldErrors.plans ? "text-danger-700" : "text-caution-700"}`}>{form.fieldErrors.plans ?? `Admin: ${comments.plans}`}</p>
              )}
            </fieldset>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <ProductField
                id="product-share"
                error={form.fieldErrors["investorSharePercent"]}
                comment={comments["investorSharePercent"]}
                label="Investors' share of net profit"
                hint="Percent, 1 to 100."
              >
                {input("product-share", "investorSharePercent", "investorSharePercent", { inputMode: "decimal", className: "tabular" })}
              </ProductField>
              <div className="hidden md:block" />
              <ProductField
                id="product-min"
                error={form.fieldErrors["limits.minInvestmentCents"]}
                comment={comments["limits.minInvestmentCents"]}
                label="Smallest investment"
                hint="In US dollars, per investor."
              >
                {input("product-min", "minInvestment", "limits.minInvestmentCents", { inputMode: "decimal", className: "tabular" })}
              </ProductField>
              <ProductField
                id="product-max"
                error={form.fieldErrors["limits.maxInvestmentCents"]}
                comment={comments["limits.maxInvestmentCents"]}
                label="Largest investment"
                hint="In US dollars, per investor."
              >
                {input("product-max", "maxInvestment", "limits.maxInvestmentCents", { inputMode: "decimal", className: "tabular" })}
              </ProductField>
              <ProductField
                id="product-forecast-min"
                error={form.fieldErrors["forecast.minPercent"]}
                comment={comments["forecast.minPercent"]}
                label="Forecast return, low"
                hint="Percent. Used until there are 30 days of sales."
              >
                {input("product-forecast-min", "forecastMin", "forecast.minPercent", { inputMode: "decimal", className: "tabular" })}
              </ProductField>
              <ProductField id="product-forecast-max" error={form.fieldErrors["forecast.maxPercent"]} comment={comments["forecast.maxPercent"]} label="Forecast return, high" hint="Percent.">
                {input("product-forecast-max", "forecastMax", "forecast.maxPercent", { inputMode: "decimal", className: "tabular" })}
              </ProductField>
            </div>
          </Panel>

          <Panel title="Campaign" actions={gated ? <StatusBadge tone="neutral">Changes need approval</StatusBadge> : undefined}>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <ProductField id="product-target" error={form.fieldErrors["campaign.targetCapCents"]} comment={comments["campaign.targetCapCents"]} label="Target" hint="In US dollars.">
                {input("product-target", "target", "campaign.targetCapCents", {
                  inputMode: "decimal",
                  className: "tabular",
                })}
              </ProductField>
              <ProductField id="product-starts" error={form.fieldErrors["campaign.startsAt"]} comment={comments["campaign.startsAt"]} label="Opens (UTC)">
                {input("product-starts", "startsAt", "campaign.startsAt", {
                  type: "datetime-local",
                })}
              </ProductField>
              <ProductField id="product-ends" error={form.fieldErrors["campaign.endsAt"]} comment={comments["campaign.endsAt"]} label="Closes (UTC)">
                {input("product-ends", "endsAt", "campaign.endsAt", {
                  type: "datetime-local",
                })}
              </ProductField>
            </div>
          </Panel>

          <Panel title="Metrics">
            <p className="mb-4 text-sm text-ink-500">Investors see each one, or “Not reported” when it&apos;s empty.</p>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              <ProductField id="product-price" error={form.fieldErrors["metrics.priceCents"]} comment={comments["metrics.priceCents"]} label="Unit price (optional)" hint="In US dollars.">
                {input("product-price", "price", "metrics.priceCents", {
                  inputMode: "decimal",
                  className: "tabular",
                })}
              </ProductField>
              <ProductField id="product-margin" error={form.fieldErrors["metrics.marginPercent"]} comment={comments["metrics.marginPercent"]} label="Margin (optional)" hint="Percent.">
                {input("product-margin", "marginPercent", "metrics.marginPercent", { inputMode: "decimal", className: "tabular" })}
              </ProductField>
              <ProductField id="product-stock" error={form.fieldErrors["metrics.stockInMarket"]} comment={comments["metrics.stockInMarket"]} label="Stock in the market (optional)" hint="Units.">
                {input("product-stock", "stockInMarket", "metrics.stockInMarket", { inputMode: "numeric", className: "tabular" })}
              </ProductField>
            </div>
          </Panel>

          <Panel title="Risks">
            <p className="mb-4 text-sm text-ink-500">
              Investors see these as a list. At least one is needed.
              {gated ? " Removing a saved risk needs an admin's approval." : ""}
            </p>
            {comments.risks && <p className="mb-3 text-[13px] font-medium text-caution-700">Admin: {comments.risks}</p>}
            <ol className="flex flex-col gap-3">
              {form.values.risks.map((r, i) => (
                <li key={r.id ?? `new-${i}`} className="flex items-start gap-3">
                  <span className="label-mono mt-3 w-6 shrink-0 text-ink-400">{String(i + 1).padStart(2, "0")}</span>
                  <TextArea rows={2} aria-label={`Risk ${i + 1}`} value={r.text} readOnly={gated && r.id !== null} onChange={(e) => form.setRisk(i, e.target.value)} className="flex-1" />
                  {gated && r.id !== null ? (
                    canRequest && (
                      <Button tone="quiet" onClick={() => removal.ask(r.id as string)} aria-label={`Ask to remove risk ${i + 1}`}>
                        {direct ? "Remove" : "Ask to remove"}
                      </Button>
                    )
                  ) : (
                    <Button tone="quiet" onClick={() => form.dropRisk(i)} aria-label={`Remove risk ${i + 1}`}>
                      Remove
                    </Button>
                  )}
                </li>
              ))}
            </ol>
            {form.fieldErrors.risks && <p className="mt-2 text-[13px] font-medium text-danger-700">{form.fieldErrors.risks}</p>}
            {editable && (
              <Button className="mt-4" onClick={form.addRisk}>
                Add a risk
              </Button>
            )}
          </Panel>

          <Panel title="Documents">
            {form.values.documents.length > 0 ? (
              <ul className="divide-y divide-ink-900/10 border-y border-ink-900/10">
                {form.values.documents.map((d) => (
                  <li key={d.fileId} className="flex min-h-12 items-center gap-3 py-2 text-sm">
                    <Icon name="document" className="size-5 shrink-0 text-ink-400" />
                    <span className="flex-1 text-ink-900">{d.title}</span>
                    {editable && (
                      <Button tone="quiet" onClick={() => form.removeDocument(d.fileId)} aria-label={`Remove ${d.title}`}>
                        Remove
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-500">No documents yet, for example last year&apos;s accounts or a licence.</p>
            )}
            {editable && (
              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
                <Field id="product-document-title" label="Document name (optional)" className="flex-1">
                  <TextInput id="product-document-title" value={form.documentTitle} placeholder="2025 accounts" onChange={(e) => form.setDocumentTitle(e.target.value)} />
                </Field>
                <label className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-full border border-ink-900/20 px-5 text-sm font-semibold text-ink-900 hover:border-ink-900">
                  {form.documentUploading ? "Uploading…" : "Add a PDF"}
                  <input
                    type="file"
                    accept="application/pdf"
                    className="sr-only"
                    disabled={form.documentUploading}
                    onChange={(e) => {
                      void form.addDocument(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            )}
            <p className="mt-2 text-xs text-ink-500">{fileHint("document")}</p>
            {form.documentError && <p className="mt-1 text-[13px] font-medium text-danger-700">{form.documentError}</p>}
          </Panel>
        </fieldset>

        {gated && termCount > 0 && editable && (
          <Notice tone="caution">
            You changed {termCount} {termCount === 1 ? "term" : "terms"}. {direct ? "They apply to new investments once you confirm." : termCount === 1 ? "An admin has to approve it first." : "An admin has to approve them first."} Save keeps the other
            changes only.
          </Notice>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          {product.reviewStatus === "in_review" && canSubmit && (
            <Button busy={form.withdrawing} busyLabel="Taking back…" onClick={() => void form.takeBack()}>
              Take back to draft
            </Button>
          )}
          {gated && termCount > 0 && editable && canRequest && <Button onClick={form.terms.open}>{changeTermsLabel(direct)}</Button>}
          {editable && (
            <Button type="submit" tone={draftLike && canSubmit ? "secondary" : "primary"} busy={form.pending && !form.submitting} busyLabel="Saving…">
              Save
            </Button>
          )}
          {draftLike && canSubmit && editable && (
            <Button tone="primary" busy={form.submitting} busyLabel="Sending…" onClick={() => void form.sendForReview()}>
              Send for review
            </Button>
          )}
        </div>
      </form>

      <Dialog
        open={form.terms.isOpen}
        onClose={form.terms.close}
        title={direct ? "Change these terms?" : "Ask to change these terms?"}
        error={form.terms.error}
        onSubmit={form.terms.submit}
        actions={
          <>
            <Button onClick={form.terms.close}>Cancel</Button>
            <Button type="submit" tone="primary" busy={form.terms.pending} busyLabel="Sending…">
              {direct ? "Change terms" : "Send request"}
            </Button>
          </>
        }
      >
        <p className="text-sm">Running investments keep their terms. New investments use the new ones.</p>
        <TermsDiff changes={form.pendingTerms} current={product} />
        <Field id="terms-reason" label="Reason" hint="An admin reads this. It goes in the audit log." error={form.terms.fieldErrors.reason}>
          <TextArea
            id="terms-reason"
            rows={3}
            value={form.terms.values.reason}
            onChange={(e) => form.terms.setValue("reason", e.target.value)}
            {...errorProps("terms-reason", form.terms.fieldErrors.reason)}
          />
        </Field>
      </Dialog>

      <Dialog
        open={removal.isOpen}
        onClose={removal.close}
        title={direct ? "Remove this risk?" : "Ask to remove this risk?"}
        error={removal.error}
        onSubmit={removal.submit}
        actions={
          <>
            <Button onClick={removal.close}>Keep it</Button>
            <Button type="submit" tone="primary" busy={removal.pending} busyLabel="Sending…">
              {direct ? "Remove risk" : "Send request"}
            </Button>
          </>
        }
      >
        <blockquote className="rounded-xl bg-sand-50 p-3 text-sm">{product.risks.find((r) => r.id === removal.riskId)?.text}</blockquote>
        <p className="text-sm">{direct ? "Investors stop seeing it at once." : "Investors keep seeing it until an admin approves."}</p>
        <Field id="risk-reason" label="Reason" hint="Goes in the audit log." error={removal.fieldErrors.reason}>
          <TextArea id="risk-reason" rows={3} value={removal.values.reason} onChange={(e) => removal.setValue("reason", e.target.value)} {...errorProps("risk-reason", removal.fieldErrors.reason)} />
        </Field>
      </Dialog>
    </>
  );
}

/** One input with its label, its error, and the admin's review comment on it (A41). */
function ProductField({
  id,
  label,
  hint,
  error,
  comment,
  className,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  comment?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Field id={id} label={label} error={error} className={className} hint={comment ? <span className="font-medium text-caution-700">Admin: {comment}</span> : hint}>
      {children}
    </Field>
  );
}

/** Before and after, for each changed term. */
function TermsDiff({ changes, current }: { changes: Record<string, unknown>; current: ProductAdmin }) {
  const before: Record<string, unknown> = gatedValues(current);
  return (
    <dl className="divide-y divide-ink-900/10 rounded-xl border border-ink-900/10 text-sm">
      {Object.entries(changes).map(([path, value]) => (
        <div key={path} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 px-3 py-2">
          <dt className="text-ink-500">{fieldLabel(path)}</dt>
          <dd className="text-right tabular">
            <span className="text-ink-500 line-through">{formatFieldValue(path, before[path])}</span> <span className="font-semibold text-ink-900">{formatFieldValue(path, value)}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
