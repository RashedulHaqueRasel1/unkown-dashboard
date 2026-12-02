"use client";

import Link from "next/link";
import { useRequestDecisions } from "@/hooks/products/useCampaign";
import { approvalNeedsStepUp, isOverdue } from "@/lib/products/campaign";
import { fieldLabel, formatFieldValue, REQUEST_TYPES, requestStatus } from "@/lib/products/labels";
import { Button, CodeInput, Dialog, EmptyState, Field, FormError, LocalTime, StatusBadge, TextArea, errorProps } from "@/components/ui";
import { SettlementSummary } from "@/components/sales/SettlementSummary";
import type { ChangeRequest } from "@/types/products";

/**
 * Requests on a product, or all of a company's (flow F6, A45 to A48). An
 * admin approves or rejects; a company cancels its own pending ones.
 */
export function RequestList({
  requests,
  mode,
  showProduct = false,
  now,
}: {
  requests: ChangeRequest[];
  mode: "admin" | "company";
  showProduct?: boolean;
  now: number;
}) {
  const d = useRequestDecisions();

  if (requests.length === 0) {
    return (
      <EmptyState icon="clock" title="No requests">
        {mode === "company" ? "When you ask to resume, close or change terms, the request shows here." : showProduct ? "Nothing is waiting for a decision." : "Nothing is waiting on this product."}
      </EmptyState>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {d.error && <FormError>{d.error}</FormError>}
      <ul className="divide-y divide-ink-900/10 border-y border-ink-900/10">
        {requests.map((r) => {
          const status = requestStatus(r.status);
          const late = r.status === "pending" && mode === "admin" && isOverdue(r.requestedAt, now);
          const changed = Object.entries(r.changes);
          return (
            <li key={r.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 text-sm">
                <p className="font-semibold text-ink-900">
                  {REQUEST_TYPES[r.type]}
                  {showProduct && (
                    <>
                      {" · "}
                      <Link href={`/products/${encodeURIComponent(r.product.id)}?tab=campaign`} className="underline underline-offset-2">
                        {r.product.name}
                      </Link>
                    </>
                  )}
                </p>
                <p className={late ? "font-medium text-danger-700" : "text-ink-500"}>
                  Asked by {r.requestedBy.name} · <LocalTime iso={r.requestedAt} />
                  {late && " · waiting over a day"}
                </p>
                {changed.length > 0 && r.type !== "remove_risk" && (
                  <dl className="mt-2 flex flex-col gap-0.5">
                    {changed.map(([path, value]) => (
                      <div key={path} className="flex flex-wrap gap-x-2">
                        <dt className="text-ink-500">{fieldLabel(path)}:</dt>
                        <dd className="tabular">
                          <span className="text-ink-500 line-through">{formatFieldValue(path, r.current[path])}</span> → <span className="font-medium">{formatFieldValue(path, value)}</span>
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
                {r.type === "remove_risk" && typeof r.current.text === "string" && <p className="mt-2 text-ink-700">“{r.current.text}”</p>}
                <p className="mt-2 text-ink-700">“{r.reason}”</p>
                {r.decisionReason && <p className="mt-1 text-ink-500">Admin: {r.decisionReason}</p>}
              </div>
              <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                {r.status === "pending" && mode === "admin" && (
                  <div className="flex gap-2">
                    <Button tone="primary" onClick={() => void d.startApprove(r)}>
                      Approve
                    </Button>
                    <Button onClick={() => d.startReject(r)}>Reject</Button>
                  </div>
                )}
                {r.status === "pending" && mode === "company" && (
                  <Button busy={d.cancelling} busyLabel="Cancelling…" onClick={() => void d.cancel(r.id)}>
                    Cancel request
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <Dialog
        open={d.approve.isOpen}
        onClose={d.approve.close}
        title={d.request ? `Approve: ${REQUEST_TYPES[d.request.type]}?` : "Approve?"}
        error={d.approve.error}
        onSubmit={d.approve.submit}
        actions={
          <>
            <Button onClick={d.approve.askingCode ? d.approve.back : d.approve.close}>{d.approve.askingCode ? "Back" : "Cancel"}</Button>
            <Button type="submit" tone="primary" busy={d.approve.pending} busyLabel="Approving…">
              {d.approve.askingCode ? "Confirm and approve" : "Approve"}
            </Button>
          </>
        }
      >
        {d.approve.askingCode ? (
          <>
            <CodeInput id="approve-code" label="Code from your authenticator app" value={d.approve.code} onChange={d.approve.setCode} invalid={Boolean(d.approve.codeError)} />
            {d.approve.codeError && <p className="text-[13px] font-medium text-danger-700">{d.approve.codeError}</p>}
          </>
        ) : (
          <>
            <p className="text-sm">
              {d.request?.type === "resume" && "The campaign goes live again now, and people watching it are told."}
              {d.request?.type === "close" && "The campaign closes for good. Running investments pay out as normal."}
              {d.request?.type === "change_terms" && "New investments use the new terms. Running ones keep theirs."}
              {d.request?.type === "remove_risk" && "Investors stop seeing this risk."}
              {d.request?.type === "correction" && "The sales record and chart change, and every payout that used this period is settled."}
              {d.request && approvalNeedsStepUp(d.request.type) && " You'll be asked for your authenticator code."}
            </p>
            {d.request?.type === "correction" &&
              (d.settlement?.preview ? (
                <SettlementSummary preview={d.settlement.preview} />
              ) : d.settlement?.error ? (
                <FormError>{`The effect didn't load: ${d.settlement.error}`}</FormError>
              ) : (
                <p className="text-sm text-ink-500">Working out who was paid too much or too little…</p>
              ))}
            <Field id="approve-request-reason" label="Note (optional)" hint="Goes in the audit log." error={d.approve.fieldErrors.reason}>
              <TextArea id="approve-request-reason" rows={2} value={d.approve.values.reason} onChange={(e) => d.approve.setValue("reason", e.target.value)} />
            </Field>
          </>
        )}
      </Dialog>

      <Dialog
        open={d.reject.isOpen}
        onClose={d.reject.close}
        title={d.request ? `Reject: ${REQUEST_TYPES[d.request.type]}?` : "Reject?"}
        error={d.reject.error}
        onSubmit={d.reject.submit}
        actions={
          <>
            <Button onClick={d.reject.close}>Cancel</Button>
            <Button type="submit" tone="danger" busy={d.reject.pending} busyLabel="Rejecting…">
              Reject request
            </Button>
          </>
        }
      >
        <p className="text-sm">Nothing changes. The company gets your reason by email.</p>
        <Field id="reject-request-reason" label="Reason" hint="The company sees this." error={d.reject.fieldErrors.reason}>
          <TextArea id="reject-request-reason" rows={3} value={d.reject.values.reason} onChange={(e) => d.reject.setValue("reason", e.target.value)} {...errorProps("reject-request-reason", d.reject.fieldErrors.reason)} />
        </Field>
      </Dialog>
    </div>
  );
}
