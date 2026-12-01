"use client";

import { useCallback, useState, type FormEvent } from "react";
import { useStepUp } from "@/hooks/auth/useStepUp";
import { useDialogForm } from "@/hooks/shared/useForm";
import type { ActionResult } from "@/types/shared";

/**
 * A dialog form whose action may need a fresh authenticator code (rule S5):
 * closing a campaign, approving changed terms or a close, the emergency
 * switches.
 *
 * It follows the API's own flow: send the form; the action checks its fields
 * first, so mistakes show before any code is asked for. If the API answers
 * `step_up_required` (no code yet, or it ran out), the code boxes show; a
 * good code sends the form again. An action that never needs a code (a
 * company's request) simply never gets that answer.
 */
export function useStepUpForm<V extends Record<string, unknown>, T>(
  action: (values: V) => Promise<ActionResult<T>>,
  initial: V,
  options: { onSuccess?: (data: T) => void } = {},
) {
  const form = useDialogForm(action, initial, options);
  const stepUp = useStepUp();
  const [askingCode, setAskingCode] = useState(false);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const { submit: send, open: openForm } = form;
  const { verify, forget } = stepUp;

  const sendForm = useCallback(async () => {
    const res = await send();
    if (!res.ok && res.error.code === "step_up_required") {
      forget();
      setCode("");
      setCodeError(null);
      setAskingCode(true);
    }
    return res;
  }, [send, forget]);

  const submit = useCallback(
    async (e?: FormEvent) => {
      e?.preventDefault();
      if (!askingCode) return sendForm();
      setCodeError(null);
      const checked = await verify(code);
      if (!checked.ok) {
        setCodeError(checked.error.fields?.code ?? checked.error.message);
        return checked;
      }
      setAskingCode(false);
      return sendForm();
    },
    [askingCode, sendForm, verify, code],
  );

  return {
    ...form,
    // While the code boxes show, the form's own "enter your code" error would only repeat them.
    error: askingCode ? null : form.error,
    submit,
    pending: form.pending || stepUp.pending,
    open: useCallback(() => {
      setAskingCode(false);
      setCode("");
      setCodeError(null);
      openForm();
    }, [openForm]),
    /** Show the code boxes instead of the form's fields. */
    askingCode,
    back: useCallback(() => setAskingCode(false), []),
    code,
    setCode,
    codeError,
  };
}
