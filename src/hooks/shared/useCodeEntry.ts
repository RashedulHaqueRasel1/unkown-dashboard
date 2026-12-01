"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AUTH_CODE_LENGTH } from "@/lib/utils/validation";

/**
 * The authenticator code boxes: sends the code once all six digits are in, or
 * when the button is pressed. A new error (a wrong code) clears the boxes and
 * puts the cursor back in the first one, ready for the next try.
 *
 * With `focusFirst`, the cursor starts in the first box, for a code step that
 * opens after a button press rather than on a page of its own.
 */
export function useCodeEntry(onSubmit: (code: string) => void, busy: boolean, error: string | null = null, firstBoxId?: string, focusFirst = false) {
  const [code, setCode] = useState("");
  const [missing, setMissing] = useState(false);
  // Adjusting state during render, not in an effect, so the old digits never flash.
  const [lastError, setLastError] = useState(error);
  if (error !== lastError) {
    setLastError(error);
    if (error) setCode("");
  }

  useEffect(() => {
    if (error && firstBoxId) document.getElementById(firstBoxId)?.focus();
  }, [error, firstBoxId]);

  useEffect(() => {
    if (focusFirst && firstBoxId) document.getElementById(firstBoxId)?.focus();
  }, [focusFirst, firstBoxId]);

  function submit(e?: FormEvent) {
    e?.preventDefault();
    if (code.length !== AUTH_CODE_LENGTH) return setMissing(true);
    setMissing(false);
    onSubmit(code);
  }

  function change(next: string) {
    setCode(next);
    setMissing(false);
    if (next.length === AUTH_CODE_LENGTH && !busy) onSubmit(next);
  }

  return { code, missing, change, submit };
}
