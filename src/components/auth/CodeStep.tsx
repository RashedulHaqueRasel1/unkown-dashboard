"use client";

import type { ReactNode } from "react";
import { useCodeEntry } from "@/hooks/shared/useCodeEntry";
import { AUTH_CODE_LENGTH } from "@/lib/utils/validation";
import { CodeInput, FormError, SubmitButton } from "@/components/ui";

/**
 * The 6-digit code from the authenticator app. It sends once all six digits
 * are in, or when the button is pressed. Used for sign-in and for the first
 * code after an invite.
 */
export function CodeStep({
  id,
  title,
  intro,
  buttonLabel,
  busy,
  error,
  onSubmit,
  before,
  beforeForm,
}: {
  id: string;
  title: string;
  intro: ReactNode;
  buttonLabel: string;
  busy: boolean;
  error: string | null;
  onSubmit: (code: string) => void;
  before?: ReactNode;
  /** Between the intro and the code boxes, e.g. the QR code to scan first. */
  beforeForm?: ReactNode;
}) {
  const { code, missing, change, submit } = useCodeEntry(onSubmit, busy, error, id, true);

  return (
    <div>
      {before}
      <h1 className="text-2xl font-semibold">{title}</h1>
      <div id={`${id}-hint`} className="mt-2 text-[15px] leading-relaxed text-ink-500">
        {intro}
      </div>
      {beforeForm}

      <form onSubmit={submit} noValidate className="mt-6 space-y-5">
        {error && <FormError>{error}</FormError>}
        <CodeInput
          id={id}
          label="Code from your authenticator app"
          value={code}
          onChange={change}
          length={AUTH_CODE_LENGTH}
          invalid={missing || Boolean(error)}
          disabled={busy}
          describedBy={missing ? `${id}-error` : `${id}-hint`}
        />
        {missing && (
          <p id={`${id}-error`} className="text-[13px] font-medium text-danger-700">
            Enter all 6 digits of the code.
          </p>
        )}
        <SubmitButton busy={busy} busyLabel="Checking…">
          {buttonLabel}
        </SubmitButton>
      </form>
    </div>
  );
}
