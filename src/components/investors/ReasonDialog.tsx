"use client";

import type { FormEvent, ReactNode } from "react";
import { Button, CodeInput, Dialog, Field, TextArea, errorProps, type ButtonTone } from "@/components/ui";

/** What a reason dialog needs from `useStepUpForm` (or `useDialogForm`, which never asks for a code). */
export type ReasonForm = {
  isOpen: boolean;
  close: () => void;
  submit: (e?: FormEvent) => unknown;
  error: string | null;
  pending: boolean;
  values: { reason: string };
  setValue: (key: "reason", value: string) => void;
  fieldErrors: Record<string, string>;
  askingCode?: boolean;
  back?: () => void;
  code?: string;
  setCode?: (code: string) => void;
  codeError?: string | null;
};

/**
 * A confirmation that says what will happen, takes a reason for the audit
 * log, and asks for a fresh authenticator code when the API wants one.
 */
export function ReasonDialog({
  id,
  form,
  title,
  confirm,
  busyLabel,
  tone = "primary",
  reasonLabel = "Reason",
  reasonHint = "Goes in the audit log.",
  children,
}: {
  id: string;
  form: ReasonForm;
  title: string;
  confirm: string;
  busyLabel: string;
  tone?: ButtonTone;
  reasonLabel?: string;
  reasonHint?: ReactNode;
  children?: ReactNode;
}) {
  const asking = Boolean(form.askingCode);
  return (
    <Dialog
      open={form.isOpen}
      onClose={form.close}
      title={title}
      error={form.error}
      onSubmit={(e) => void form.submit(e)}
      actions={
        <>
          <Button onClick={asking ? form.back : form.close}>{asking ? "Back" : "Cancel"}</Button>
          <Button type="submit" tone={tone} busy={form.pending} busyLabel={asking ? "Checking…" : busyLabel}>
            {asking ? "Confirm" : confirm}
          </Button>
        </>
      }
    >
      {asking ? (
        <>
          <CodeInput
            id={`${id}-code`}
            label="Code from your authenticator app"
            value={form.code ?? ""}
            onChange={(code) => form.setCode?.(code)}
            invalid={Boolean(form.codeError)}
            describedBy={form.codeError ? `${id}-code-error` : undefined}
          />
          {form.codeError && (
            <p id={`${id}-code-error`} className="text-[13px] font-medium text-danger-700">
              {form.codeError}
            </p>
          )}
        </>
      ) : (
        <>
          {children}
          <Field id={`${id}-reason`} label={reasonLabel} hint={reasonHint} error={form.fieldErrors.reason}>
            <TextArea id={`${id}-reason`} rows={3} value={form.values.reason} onChange={(e) => form.setValue("reason", e.target.value)} {...errorProps(`${id}-reason`, form.fieldErrors.reason)} />
          </Field>
        </>
      )}
    </Dialog>
  );
}
