"use client";

import type { ReactNode } from "react";
import { useEyeChecks, useKycDecision } from "@/hooks/investors/useKyc";
import { REJECT_REASON_MAX } from "@/lib/investors/form";
import { autoChecks, eyeChecks, initials, type CheckState } from "@/lib/investors/kyc-review";
import { DOCUMENT_TYPES, REDO_STEPS, kycStatus, redoStepLabel } from "@/lib/investors/labels";
import { cn } from "@/lib/utils/cn";
import { countryName, formatDate } from "@/lib/utils/format";
import { Button, Dialog, Field, Icon, LocalTime, Notice, Select, StatusBadge, TextArea, errorProps, type IconName } from "@/components/ui";
import { KycPhotos, type KycPhoto } from "./KycPhotos";
import { ReasonDialog } from "./ReasonDialog";
import type { KycReview, RejectReason } from "@/types/investors";

/**
 * One identity check (flow F11), laid out for a quick, careful decision: the
 * decision bar stays in view; the photos sit on the left, large and zoomable,
 * next to what the investor typed; the checks the data answers are ticked for
 * the reviewer, and the ones only a person can do are listed to tick by eye.
 */
export function KycPanel({
  investorId,
  name,
  review: r,
  reasons,
  canDecide,
  nextHref,
  position,
}: {
  investorId: string;
  name: string;
  review: KycReview;
  reasons: RejectReason[];
  canDecide: boolean;
  /** From the queue: where to go after a decision. */
  nextHref?: string | null;
  /** From the queue: "2 of 7 waiting". */
  position?: ReactNode;
}) {
  const d = useKycDecision(investorId, { reasons, nextHref });
  const status = kycStatus(r.status);
  const { reject } = d;
  const checks = autoChecks(r);
  const eye = eyeChecks(r);
  const ticks = useEyeChecks(eye.map((c) => c.key));
  const failing = checks.filter((c) => c.state === "fail").length;
  const docLabel = r.document ? DOCUMENT_TYPES[r.document.type] : "ID";

  const photos: KycPhoto[] = [
    { key: "front", label: r.document?.type === "passport" ? "Passport photo page" : `${docLabel}, front`, image: r.images.documentFront },
    ...(r.document?.type === "passport" ? [] : [{ key: "back", label: `${docLabel}, back`, image: r.images.documentBack }]),
    { key: "selfie", label: "Selfie", image: r.images.selfie },
  ];

  return (
    <div className="flex flex-col gap-6">
      {d.notice && <Notice tone="success">{d.notice}</Notice>}
      {r.flags.map((f) => (
        <p key={f.code} role="alert" className="flex items-start gap-2.5 rounded-2xl border border-danger-700/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700">
          <Icon name="alert" className="mt-0.5 size-4 shrink-0" />
          {f.message}
        </p>
      ))}

      {/* The decision bar: who, where they stand, and the two buttons, always in reach. */}
      <section aria-label="Decision" className="card z-20 lg:sticky lg:top-[4.75rem] flex flex-wrap items-center gap-x-5 gap-y-4 p-4 sm:p-5">
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <span aria-hidden="true" className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-navy-900 font-heading text-base font-bold text-white">
            {initials(name)}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="truncate font-heading text-lg font-bold text-ink-900">{name}</p>
              <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
            </div>
            <p className="mt-0.5 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-ink-500">
              {r.submittedAt && (
                <span>
                  Sent <LocalTime iso={r.submittedAt} />
                </span>
              )}
              {position}
            </p>
          </div>
        </div>
        {canDecide && r.status === "pending" && (
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <Button tone="danger" onClick={reject.open} data-shortcut="reject" aria-keyshortcuts="r" className="flex-1 sm:flex-none">
              <Icon name="x" className="size-4" />
              Reject
              <Kbd>R</Kbd>
            </Button>
            <Button tone="accent" onClick={d.approve.open} data-shortcut="approve" aria-keyshortcuts="a" className="flex-1 sm:flex-none">
              <Icon name="check" className="size-4" />
              Approve
              <Kbd>A</Kbd>
            </Button>
          </div>
        )}
        {canDecide && r.status === "approved" && (
          <Button tone="secondary" onClick={d.revoke.open}>
            Take back approval
          </Button>
        )}
      </section>

      {r.rejection && (
        <Notice tone="caution">
          The investor was told: &ldquo;{r.rejection.reason}&rdquo; They redo: {redoStepLabel(r.rejection.redoStep)}.
        </Notice>
      )}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card
            icon="camera"
            title="Photos"
            aside={<span className="text-[13px] text-ink-500">Links last 5 minutes · each view is audited</span>}
          >
            <KycPhotos photos={photos} />
          </Card>

          <Card icon="user" title="What they typed">
            <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
              <Fact label="Full name" value={r.personal?.fullName} strong />
              <Fact
                label="Date of birth"
                value={r.personal ? `${formatDate(`${r.personal.dateOfBirth}T12:00:00Z`)}${r.ageYears !== null ? ` · ${r.ageYears} years` : ""}` : null}
              />
              <Fact label="Nationality" value={r.personal ? countryName(r.personal.nationality) : null} />
              <Fact label="Document" value={r.document ? DOCUMENT_TYPES[r.document.type] : null} />
              <Fact
                label="Address"
                wide
                value={
                  r.address
                    ? [r.address.line1, r.address.line2, r.address.city, r.address.postcode, countryName(r.address.country)].filter(Boolean).join(", ")
                    : null
                }
              />
              {r.documentNumber && <Fact label="Document number" value={<span className="tabular">{r.documentNumber}</span>} />}
            </dl>
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <Card
            icon="shield"
            title="Checks"
            aside={
              <StatusBadge tone={failing ? "danger" : "success"}>{failing ? `${failing} to look at` : "All clear"}</StatusBadge>
            }
          >
            <ul className="flex flex-col gap-3.5">
              {checks.map((c) => (
                <li key={c.key} className="flex items-start gap-3">
                  <CheckMark state={c.state} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink-900">{c.label}</p>
                    <p className={cn("text-[13px]", c.state === "fail" ? "text-danger-700" : "text-ink-500")}>{c.detail}</p>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-6 border-t border-mist-200 pt-5">
              <div className="flex items-center justify-between gap-3">
                <p className="label-caps text-ink-400">Check by eye</p>
                <span className="text-xs font-semibold text-ink-500 tabular">
                  {ticks.done} of {ticks.total}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-mist-100" aria-hidden="true">
                <div className="h-full rounded-full bg-green-500 transition-[width] duration-300" style={{ width: `${(ticks.done / ticks.total) * 100}%` }} />
              </div>
              <ul className="mt-3 flex flex-col">
                {eye.map((c) => (
                  <li key={c.key}>
                    <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl px-2 py-2 -mx-2 hover:bg-mist-50">
                      <input
                        type="checkbox"
                        checked={ticks.isTicked(c.key)}
                        onChange={() => ticks.toggle(c.key)}
                        className="mt-0.5 size-4.5 shrink-0 cursor-pointer rounded accent-green-700"
                      />
                      <span className={cn("text-sm", ticks.isTicked(c.key) ? "text-ink-500 line-through decoration-ink-400/60" : "text-ink-900")}>{c.label}</span>
                    </label>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-ink-400">Just for you: ticks aren&apos;t saved and don&apos;t block a decision.</p>
            </div>
          </Card>

          <Card icon="clock" title="History">
            <ol className="relative flex flex-col gap-5 border-l border-mist-200 pl-5">
              {r.submittedAt && (
                <TimelineItem tone="neutral" title="Sent for review">
                  <LocalTime iso={r.submittedAt} />
                </TimelineItem>
              )}
              {r.history.map((h, i) => (
                <TimelineItem key={`${h.at}-${i}`} tone={h.status === "approved" ? "success" : "danger"} title={`${kycStatus(h.status).label}${h.by ? ` by ${h.by.name}` : ""}`}>
                  <LocalTime iso={h.at} />
                  {h.reason && <span className="mt-1 block text-ink-700">&ldquo;{h.reason}&rdquo;</span>}
                </TimelineItem>
              ))}
              {!r.submittedAt && r.history.length === 0 && <li className="text-sm text-ink-500">Nothing yet.</li>}
            </ol>
          </Card>
        </div>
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

function Card({ icon, title, aside, children }: { icon: IconName; title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-base font-bold">
          <span className="flex size-8 items-center justify-center rounded-lg bg-navy-50 text-navy-700">
            <Icon name={icon} className="size-4" />
          </span>
          {title}
        </h2>
        {aside}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Fact({ label, value, strong, wide }: { label: string; value: ReactNode; strong?: boolean; wide?: boolean }) {
  return (
    <div className={cn("min-w-0", wide && "sm:col-span-2")}>
      <dt className="label-caps text-ink-400">{label}</dt>
      <dd className={cn("mt-1 break-words text-sm", value ? "text-ink-900" : "text-ink-400", strong && !!value && "font-semibold")}>{value || "Not given"}</dd>
    </div>
  );
}

const marks: Record<CheckState, { icon: IconName; box: string; label: string }> = {
  pass: { icon: "check", box: "bg-success-50 text-success-700", label: "Passed" },
  fail: { icon: "x", box: "bg-danger-50 text-danger-700", label: "Needs a look" },
  unknown: { icon: "minus", box: "bg-mist-100 text-ink-500", label: "Unknown" },
};

function CheckMark({ state }: { state: CheckState }) {
  const m = marks[state];
  return (
    <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg", m.box)}>
      <Icon name={m.icon} className="size-4" />
      <span className="sr-only">{m.label}</span>
    </span>
  );
}

function TimelineItem({ tone, title, children }: { tone: "neutral" | "success" | "danger"; title: string; children: ReactNode }) {
  return (
    <li className="relative">
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-1 -left-[1.6875rem] size-3 rounded-full ring-4 ring-white",
          tone === "success" ? "bg-success-500" : tone === "danger" ? "bg-danger-700" : "bg-navy-300",
        )}
      />
      <p className="text-sm font-semibold text-ink-900">{title}</p>
      <p className="text-[13px] text-ink-500">{children}</p>
    </li>
  );
}

function Kbd({ children }: { children: string }) {
  return (
    <kbd aria-hidden="true" className="ml-1 hidden rounded-md bg-white/20 px-1.5 py-0.5 font-sans text-[11px] font-semibold lg:inline">
      {children}
    </kbd>
  );
}
