"use client";

import { useProductReview } from "@/hooks/products/useCampaign";
import { GATED_FIELDS } from "@/lib/products/form";
import { fieldLabel } from "@/lib/products/labels";
import { Button, DateTimeInput, Dialog, Field, Panel, Select, TextArea, errorProps } from "@/components/ui";
import { formatCents } from "@/lib/utils/format";

const COMMENT_FIELDS = ["", ...GATED_FIELDS, "round.slotTerms", "description", "imageFileIds", "risks", "documents", "metrics.priceCents", "metrics.marginPercent", "metrics.stockInMarket"];

/**
 * An admin's review (flow F5, A40, A41): approve, which schedules the
 * campaign, or send it back with comments that show next to their fields.
 */
export function ProductReview({
  productId,
  productName,
  inReview,
  missing,
  companyName,
  companyDebtCents = 0,
}: {
  productId: string;
  productName: string;
  inReview: boolean;
  companyName?: string;
  /** What the company owes the reserve fund. It doesn't block approval, but the admin should see it. */
  companyDebtCents?: number;
  /** What the product still lacks (`missingForReview`). While anything is missing, Approve would be refused. */
  missing: Record<string, string>;
}) {
  const review = useProductReview(productId);
  const { approve, changes, approveProblems } = review;
  const gaps = Object.entries(missing);

  return (
    <Panel title={inReview ? "Waiting for your review" : "Review"}>
      <p className="text-sm text-ink-500">
        {inReview
          ? "The company sent this for review. Approving schedules the campaign for its opening time."
          : "This is still a draft. You can approve it directly, or send comments."}
      </p>
      {companyDebtCents > 0 && (
        <div role="status" className="mt-3 rounded-xl border border-caution-700/20 bg-caution-50 p-3 text-sm text-ink-900">
          <p className="font-semibold">
            {companyName ?? "This company"} owes {formatCents(companyDebtCents)} from earlier rounds.
          </p>
          <p className="mt-1 text-ink-500">The reserve fund paid investors for it. You can still approve; the debt stays on the company&apos;s account until it pays with Add dollars.</p>
        </div>
      )}
      {gaps.length > 0 && (
        <div className="mt-3 rounded-xl border border-caution-700/20 bg-caution-50 p-3 text-sm text-ink-900">
          <p className="font-semibold">It can&apos;t be approved yet. The company still has to fill in:</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            {gaps.map(([field, message]) => (
              <li key={field}>
                {fieldLabel(field)}: {message}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-ink-500">Use Ask for changes to tell them, or open the product as the company and fill it in.</p>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button tone="primary" onClick={approve.open} disabled={gaps.length > 0}>
          Approve
        </Button>
        <Button onClick={changes.open}>Ask for changes</Button>
      </div>

      <Dialog
        open={approve.isOpen}
        onClose={approve.close}
        title={`Approve ${productName}?`}
        error={approve.error}
        onSubmit={approve.submit}
        actions={
          <>
            <Button onClick={approve.close}>Cancel</Button>
            <Button type="submit" tone="primary" busy={approve.pending} busyLabel="Approving…">
              Approve
            </Button>
          </>
        }
      >
        {companyDebtCents > 0 && (
          <p className="rounded-xl border border-caution-700/20 bg-caution-50 p-3 text-sm">
            Warning: {companyName ?? "the company"} owes {formatCents(companyDebtCents)} to the admin from earlier rounds.
          </p>
        )}
        {approveProblems.length > 0 && (
          <div role="alert" className="rounded-xl border border-danger-700/20 bg-danger-50 p-3 text-sm text-ink-900">
            <p className="font-semibold">The product isn&apos;t ready:</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {approveProblems.map((p) => (
                <li key={p.field}>
                  {p.label}: {p.message}
                </li>
              ))}
            </ul>
          </div>
        )}
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>The campaign is scheduled, and goes live at its opening time.</li>
          <li>Investors see it on Explore from then.</li>
        </ul>
        <Field id="approve-starts" label="Open at a different time (optional)" hint="Leave empty to keep the company's opening time." error={approve.fieldErrors.startsAt}>
          <DateTimeInput id="approve-starts" value={approve.values.startsAt} onChange={(v) => approve.setValue("startsAt", v)} {...errorProps("approve-starts", approve.fieldErrors.startsAt)} />
        </Field>
        <Field id="approve-reason" label="Note (optional)" hint="Goes in the audit log." error={approve.fieldErrors.reason}>
          <TextArea id="approve-reason" rows={2} value={approve.values.reason} onChange={(e) => approve.setValue("reason", e.target.value)} {...errorProps("approve-reason", approve.fieldErrors.reason)} />
        </Field>
      </Dialog>

      <Dialog
        open={changes.isOpen}
        onClose={changes.close}
        title="Ask for changes"
        error={changes.error ?? changes.fieldErrors.comments ?? null}
        onSubmit={changes.submit}
        wide
        actions={
          <>
            <Button onClick={changes.close}>Cancel</Button>
            <Button type="submit" tone="primary" busy={changes.pending} busyLabel="Sending…">
              Send to the company
            </Button>
          </>
        }
      >
        <p className="text-sm">The owner gets an email. Each comment shows next to its field.</p>
        <ol className="flex flex-col gap-4">
          {changes.values.comments.map((c, i) => (
            <li key={i} className="flex flex-col gap-2 rounded-xl border border-mist-200 p-3">
              <div className="flex items-end gap-2">
                <Field id={`comment-field-${i}`} label="About" className="flex-1">
                  <Select id={`comment-field-${i}`} value={c.field} onChange={(e) => review.setComment(i, "field", e.target.value)}>
                    {COMMENT_FIELDS.map((f) => (
                      <option key={f} value={f}>
                        {fieldLabel(f || null)}
                      </option>
                    ))}
                  </Select>
                </Field>
                {changes.values.comments.length > 1 && (
                  <Button tone="quiet" onClick={() => review.dropComment(i)} aria-label={`Remove comment ${i + 1}`}>
                    Remove
                  </Button>
                )}
              </div>
              <TextArea rows={2} aria-label={`Comment ${i + 1}`} value={c.message} onChange={(e) => review.setComment(i, "message", e.target.value)} placeholder="What needs to change" />
            </li>
          ))}
        </ol>
        <div>
          <Button onClick={review.addComment}>Add a comment</Button>
        </div>
      </Dialog>
    </Panel>
  );
}
