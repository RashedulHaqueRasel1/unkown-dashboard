"use client";

import { Button, CodeInput } from "@/components/ui";

/**
 * The pieces every money dialog shares: the code boxes shown once the API
 * asks for a fresh code (rule S5), and the buttons of a dialog that shows
 * its effect before it saves (usePreviewForm).
 */

export type CodeStep = { askingCode: boolean; code: string; setCode: (code: string) => void; codeError: string | null };

/** The code boxes a dialog shows instead of its fields once the API asks for a fresh code. */
export function CodeStepFields({ id, form }: { id: string; form: CodeStep }) {
  return (
    <>
      <CodeInput id={id} label="Code from your authenticator app" value={form.code} onChange={form.setCode} invalid={Boolean(form.codeError)} describedBy={form.codeError ? `${id}-error` : undefined} />
      {form.codeError && (
        <p id={`${id}-error`} className="text-[13px] font-medium text-danger-700">
          {form.codeError}
        </p>
      )}
    </>
  );
}

export type Previewed = CodeStep & {
  close: () => void;
  back: () => void;
  ready: boolean;
  pending: boolean;
  checking: boolean;
  check: () => Promise<unknown>;
};

/** Cancel/Back, then "Check the effect" until a preview exists, then the real button. */
export function PreviewActions({ form, apply }: { form: Previewed; apply: string }) {
  return (
    <>
      <Button onClick={form.askingCode ? form.back : form.close}>{form.askingCode ? "Back" : "Cancel"}</Button>
      {form.ready ? (
        <Button type="submit" tone="primary" busy={form.pending} busyLabel={form.askingCode ? "Checking…" : "Saving…"}>
          {form.askingCode ? `Confirm: ${apply.toLowerCase()}` : apply}
        </Button>
      ) : (
        <Button tone="primary" onClick={() => void form.check()} busy={form.checking} busyLabel="Working it out…">
          Check the effect
        </Button>
      )}
    </>
  );
}
