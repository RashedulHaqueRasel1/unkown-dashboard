"use client";

import { useProductReview } from "@/hooks/products/useCampaign";
import { GATED_FIELDS } from "@/lib/products/form";
import { fieldLabel } from "@/lib/products/labels";
import { Button, Dialog, Field, Panel, Select, TextArea, TextInput, errorProps } from "@/components/ui";

const COMMENT_FIELDS = ["", ...GATED_FIELDS, "description", "imageFileId", "risks", "documents", "metrics.priceCents", "metrics.marginPercent", "metrics.stockInMarket"];

/**
 * An admin's review (flow F5, A40, A41): approve, which schedules the
 * campaign, or send it back with comments that show next to their fields.
 */
export function ProductReview({ productId, productName, inReview }: { productId: string; productName: string; inReview: boolean }) {
  const review = useProductReview(productId);
  const { approve, changes } = review;

  return (
    <Panel title={inReview ? "Waiting for your review" : "Review"}>
      <p className="text-sm text-ink-500">
        {inReview
          ? "The company sent this for review. Approving schedules the campaign for its opening time."
          : "This is still a draft. You can approve it directly, or send comments."}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button tone="primary" onClick={approve.open}>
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
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>The campaign is scheduled, and goes live at its opening time.</li>
          <li>Investors see it on Explore from then.</li>
        </ul>
        <Field id="approve-starts" label="Open at a different time (optional, UTC)" hint="Leave empty to keep the company's opening time." error={approve.fieldErrors.startsAt}>
          <TextInput id="approve-starts" type="datetime-local" value={approve.values.startsAt} onChange={(e) => approve.setValue("startsAt", e.target.value)} {...errorProps("approve-starts", approve.fieldErrors.startsAt)} />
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
            <li key={i} className="flex flex-col gap-2 rounded-xl border border-ink-900/10 p-3">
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
