"use client";

import { useCallback, useState } from "react";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { useStepUpForm } from "@/hooks/shared/useStepUpForm";
import type { ActionResult } from "@/types/shared";

/**
 * A dialog form that shows what will happen before it happens (rule
 * "Preview before a big change", 00-rules): "Check the effect" runs the
 * preview (`dryRun`), and only then does the real button send it, asking for
 * a fresh code when the API wants one. Changing any value drops the preview,
 * so what was checked is always what is sent.
 *
 * With `needsPreview: false` (a company owner's request, which changes
 * nothing until an admin decides) the form sends straight away.
 */
export function usePreviewForm<V extends Record<string, unknown>, P, T>(
  preview: (values: V) => Promise<ActionResult<P>>,
  action: (values: V) => Promise<ActionResult<T>>,
  initial: V,
  options: { onSuccess?: (data: T) => void; needsPreview?: boolean } = {},
) {
  const { onSuccess, needsPreview = true } = options;
  const form = useStepUpForm(action, initial, { onSuccess });
  const { run, pending: checking } = useServerAction(preview);
  const [checked, setChecked] = useState<{ key: string; data: P } | null>(null);
  const [previewFields, setPreviewFields] = useState<Record<string, string>>({});
  const [previewError, setPreviewError] = useState<string | null>(null);
  const key = JSON.stringify(form.values);
  const { values, open: openForm } = form;

  const check = useCallback(async () => {
    setPreviewError(null);
    setPreviewFields({});
    const res = await run(values);
    if (res.ok) setChecked({ key: JSON.stringify(values), data: res.data });
    else if (res.error.fields && Object.keys(res.error.fields).length) setPreviewFields(res.error.fields);
    else setPreviewError(res.error.message);
    return res;
  }, [run, values]);

  const current = checked && checked.key === key ? checked.data : null;

  return {
    ...form,
    open: useCallback(() => {
      setChecked(null);
      setPreviewFields({});
      setPreviewError(null);
      openForm();
    }, [openForm]),
    /** Runs the preview for the values as they are now. */
    check,
    checking,
    /** The preview for the current values, or null once anything changed. */
    preview: current,
    /** Whether the real button may send: after a preview of these exact values, or always without one. */
    ready: !needsPreview || current !== null,
    needsPreview,
    fieldErrors: { ...previewFields, ...form.fieldErrors },
    error: previewError ?? form.error,
    pending: form.pending || checking,
  };
}
