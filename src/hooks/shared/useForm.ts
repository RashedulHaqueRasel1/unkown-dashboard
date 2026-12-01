"use client";

import { useCallback, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { useDisclosure } from "@/hooks/ui/useUi";
import type { ActionResult } from "@/types/shared";

/**
 * A form that sends its values to one server action: the values, field
 * errors (shown under each field), a form error (shown on top), `pending`,
 * and the last good answer. Feature hooks build on this, so components only
 * render what it returns.
 */
export function useForm<V extends Record<string, unknown>, T>(
  action: (values: V) => Promise<ActionResult<T>>,
  initial: V,
  options: { onSuccess?: (data: T) => void; refresh?: boolean } = {},
) {
  const router = useRouter();
  const { run, pending } = useServerAction(action);
  const [values, setValues] = useState<V>(initial);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<T | null>(null);
  const { onSuccess, refresh = true } = options;

  const setValue = useCallback(<K extends keyof V>(key: K, value: V[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setSaved(null);
  }, []);

  const submit = useCallback(
    async (e?: FormEvent) => {
      e?.preventDefault();
      setError(null);
      setFieldErrors({});
      const res = await run(values);
      if (!res.ok) {
        if (res.error.fields && Object.keys(res.error.fields).length) setFieldErrors(res.error.fields);
        else setError(res.error.message);
        return res;
      }
      setSaved(res.data);
      if (refresh) router.refresh();
      onSuccess?.(res.data);
      return res;
    },
    [run, values, refresh, router, onSuccess],
  );

  const reset = useCallback(
    (next: V = initial) => {
      setValues(next);
      setFieldErrors({});
      setError(null);
      setSaved(null);
    },
    [initial],
  );

  return { values, setValue, setValues, submit, pending, fieldErrors, error, saved, reset };
}

/**
 * A form in a dialog (a confirmation with a reason, an invite): opening it
 * starts clean, and a good answer closes it and refreshes the screen.
 */
export function useDialogForm<V extends Record<string, unknown>, T>(
  action: (values: V) => Promise<ActionResult<T>>,
  initial: V,
  options: { onSuccess?: (data: T) => void } = {},
) {
  const dialog = useDisclosure();
  const { onSuccess } = options;
  const { hide } = dialog;
  const done = useCallback(
    (data: T) => {
      hide();
      onSuccess?.(data);
    },
    [hide, onSuccess],
  );
  const form = useForm(action, initial, { onSuccess: done });
  const { reset } = form;
  const { show } = dialog;

  return {
    ...form,
    isOpen: dialog.open,
    open: useCallback(() => {
      reset();
      show();
    }, [reset, show]),
    close: hide,
  };
}
