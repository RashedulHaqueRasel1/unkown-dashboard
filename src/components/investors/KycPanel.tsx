"use client";

import { useKycDecision } from "@/hooks/investors/useKyc";
import { REJECT_REASON_MAX } from "@/lib/investors/form";
import { DOCUMENT_TYPES, REDO_STEPS, kycStatus, redoStepLabel } from "@/lib/investors/labels";
import { countryName, formatDate } from "@/lib/utils/format";
import { Button, Dialog, Facts, Field, LocalTime, Notice, Panel, Select, StatusBadge, TextArea, errorProps } from "@/components/ui";
import { ReasonDialog } from "./ReasonDialog";
import type { KycImage, KycReview, RejectReason } from "@/types/investors";

/**
 * One identity check (flow F11): the photos next to what the investor typed,
 * warnings, the history, and the decision. Photos are shown, never offered as
 * downloads, and their links last five minutes.
 */
export function KycPanel({
  investorId,
  name,
  review: r,
  reasons,
  canDecide,
  nextHref,
}: {
  investorId: string;
  name: string;
  review: KycReview;
  reasons: RejectReason[];
  canDecide: boolean;
  /** From the queue: where to go after a decision. */
  nextHref?: string | null;
}) {
  const d = useKycDecision(investorId, { reasons, nextHref });
  const status = kycStatus(r.status);
  const { reject } = d;
  const underAge = r.ageYears !== null && r.ageYears < 18;

  return (
    <div className="flex flex-col gap-6">
      {d.notice && <Notice tone="success">{d.notice}</Notice>}
      {r.flags.map((f) => (
        <p key={f.code} role="alert" className="rounded-2xl border border-danger-700/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700">
          {f.message}
        </p>
      ))}
      {underAge && <Notice tone="caution">{name} is {r.ageYears}: under 18. The API rejects this check on its own.</Notice>}

      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
        {r.submittedAt && (
          <span className="text-sm text-ink-500">
            Sent <LocalTime iso={r.submittedAt} />
          </span>
        )}
        {canDecide && r.status === "pending" && (
          <span className="ml-auto flex flex-wrap gap-2">
            <Button tone="primary" onClick={d.approve.open} data-shortcut="approve" aria-keyshortcuts="a">
              Approve identity check
            </Button>
            <Button tone="danger" onClick={reject.open} data-shortcut="reject" aria-keyshortcuts="r">
              Reject identity check
            </Button>
          </span>
        )}
        {canDecide && r.status === "approved" && (
          <span className="ml-auto">
            <Button tone="quiet" onClick={d.revoke.open}>
              Take back approval
            </Button>
          </span>
        )}
      </div>
      {r.rejection && (
        <Notice tone="caution">
          The investor was told: &ldquo;{r.rejection.reason}&rdquo; They redo: {redoStepLabel(r.rejection.redoStep)}.
        </Notice>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Photo label={r.document ? `${DOCUMENT_TYPES[r.document.type]}, front` : "ID, front"} image={r.images.documentFront} />
        {r.document?.type !== "passport" && <Photo label={r.document ? `${DOCUMENT_TYPES[r.document.type]}, back` : "ID, back"} image={r.images.documentBack} />}
        <Photo label="Selfie" image={r.images.selfie} />
      </div>
      <p className="text-[13px] text-ink-500">Photo links last five minutes. Reload the page to see them again. Each view goes in the audit log.</p>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Panel title="What they typed">
          <Facts
            items={[
              { label: "Full name", value: r.personal?.fullName ?? "—" },
              { label: "Date of birth", value: r.personal ? `${formatDate(`${r.personal.dateOfBirth}T12:00:00Z`)}${r.ageYears !== null ? ` (${r.ageYears})` : ""}` : "—" },
              { label: "Nationality", value: r.personal ? countryName(r.personal.nationality) : "—" },
              {
                label: "Address",
                value: r.address ? [r.address.line1, r.address.line2, r.address.city, r.address.postcode, countryName(r.address.country)].filter(Boolean).join(", ") : "—",
              },
              { label: "Document", value: r.document ? DOCUMENT_TYPES[r.document.type] : "—" },
              { label: "Document number", value: <span className="tabular">{r.documentNumber ?? "—"}</span> },
            ]}
          />
        </Panel>
        <Panel title="History">
          {r.history.length ? (
            <ul className="divide-y divide-ink-900/10">
              {r.history.map((h, i) => (
                <li key={`${h.at}-${i}`} className="py-2 text-sm">
                  <span className="font-medium text-ink-900">{kycStatus(h.status).label}</span>
                  <span className="text-ink-500">
                    {h.by ? ` by ${h.by.name}` : ""} · <LocalTime iso={h.at} />
                  </span>
                  {h.reason && <p className="text-ink-700">&ldquo;{h.reason}&rdquo;</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-500">No decisions yet.</p>
          )}
        </Panel>
      </div>

      <ReasonDialog
        id="kyc-approve"
        form={d.approve}
        title={`Approve ${name}'s identity check?`}
        confirm="Approve identity check"
        busyLabel="Approving…"
        reasonLabel="Note (optional)"
      >
        <p className="text-sm">They can invest now. They&apos;re told, with a link back to the product they came from.</p>
      </ReasonDialog>

      <ReasonDialog id="kyc-revoke" form={d.revoke} title="Take back the approval?" confirm="Take back approval" busyLabel="Saving…" tone="danger">
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>The check becomes rejected; they redo the ID document step.</li>
          <li>The account goes on hold: no new investments, deposits or withdrawals. Running investments keep paying out.</li>
          <li>{name} isn&apos;t told.</li>
        </ul>
      </ReasonDialog>

      <Dialog
        open={reject.isOpen}
        onClose={reject.close}
        title={`Reject ${name}'s identity check?`}
        error={reject.error}
        onSubmit={reject.submit}
        actions={
          <>
            <Button onClick={reject.close}>Cancel</Button>
            <Button type="submit" tone="danger" busy={reject.pending} busyLabel="Rejecting…">
              Reject identity check
            </Button>
          </>
        }
      >
        <Field id="reject-code" label="Why" error={reject.fieldErrors.reasonCode}>
          <Select id="reject-code" value={reject.values.reasonCode} onChange={(e) => reject.chooseReason(e.target.value)} {...errorProps("reject-code", reject.fieldErrors.reasonCode)}>
            <option value="">Choose a reason</option>
            {reasons.map((reason) => (
              <option key={reason.code} value={reason.code}>
                {reason.message}
              </option>
            ))}
            <option value="custom">Write my own</option>
          </Select>
        </Field>
        {reject.chosen && (
          <Notice tone="info">
            The investor sees: &ldquo;{reject.chosen.message}&rdquo; They redo: {redoStepLabel(reject.chosen.redoStep)}.
          </Notice>
        )}
        {reject.custom && (
          <>
            <Field
              id="reject-reason"
              label="The investor sees this"
              hint={`Write it for them. ${REJECT_REASON_MAX - reject.values.reason.trim().length} characters left.`}
              error={reject.fieldErrors.reason}
            >
              <TextArea
                id="reject-reason"
                rows={3}
                maxLength={REJECT_REASON_MAX + 20}
                value={reject.values.reason}
                onChange={(e) => reject.setValue("reason", e.target.value)}
                {...errorProps("reject-reason", reject.fieldErrors.reason)}
              />
            </Field>
            <Field id="reject-step" label="Step they redo" error={reject.fieldErrors.redoStep}>
              <Select
                id="reject-step"
                value={reject.values.redoStep}
                onChange={(e) => reject.setValue("redoStep", e.target.value as (typeof REDO_STEPS)[number]["value"])}
                {...errorProps("reject-step", reject.fieldErrors.redoStep)}
              >
                <option value="">Choose a step</option>
                {REDO_STEPS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </Field>
          </>
        )}
      </Dialog>
    </div>
  );
}

function Photo({ label, image }: { label: string; image: KycImage | null }) {
  return (
    <figure className="flex flex-col gap-2">
      <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl border border-ink-900/10 bg-sand-100">
        {image ? (
          // Short-lived links from the API's storage, shown as they are: next/image would cache them.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image.url} alt={label} draggable={false} className="size-full object-contain" referrerPolicy="no-referrer" />
        ) : (
          <span className="text-sm text-ink-500">Not sent</span>
        )}
      </div>
      <figcaption className="text-[13px] text-ink-500">{label}</figcaption>
    </figure>
  );
}
