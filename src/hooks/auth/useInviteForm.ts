"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { acceptInvite } from "@/actions/auth/invite";
import { verifyCode } from "@/actions/auth/login";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { CONSOLE_HOME } from "@/lib/navigation/console";
import { PASSWORD_MIN_LENGTH } from "@/lib/utils/validation";
import type { AuthenticatorSetup } from "@/types/auth";

/**
 * Accepting an invite (flow F3): choose a password (A8), add the authenticator
 * app from the QR code, then type its first code (A2), which signs in and
 * opens the dashboard.
 */
export function useInviteForm(token: string) {
  const router = useRouter();
  const { run: runAccept, pending: accepting } = useServerAction(acceptInvite);
  const { run: runVerify, pending: verifying } = useServerAction(verifyCode);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [setup, setSetup] = useState<AuthenticatorSetup | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const fields: Record<string, string> = {};
    if (password.length < PASSWORD_MIN_LENGTH) fields.password = `Use at least ${PASSWORD_MIN_LENGTH} characters.`;
    else if (confirm !== password) fields.confirm = "The two passwords don't match.";
    setFieldErrors(fields);
    if (Object.keys(fields).length) return;

    const res = await runAccept(token, password);
    if (!res.ok) {
      if (res.error.fields) return setFieldErrors(res.error.fields);
      return setError(res.error.message);
    }
    setPassword("");
    setConfirm("");
    setSetup(res.data);
  }

  async function submitCode(code: string) {
    if (!setup) return;
    setCodeError(null);
    const res = await runVerify(setup.challengeToken, code);
    if (res.ok) {
      setDone(true);
      router.replace(CONSOLE_HOME);
      router.refresh();
      return;
    }
    setCodeError(res.error.restart ? "That code was wrong too many times. Open the invite link again to start over." : (res.error.fields?.code ?? res.error.message));
  }

  return {
    password,
    setPassword,
    confirm,
    setConfirm,
    showPassword,
    toggleShowPassword: () => setShowPassword((s) => !s),
    fieldErrors,
    error,
    handleSubmit,
    setup,
    codeError,
    submitCode,
    done,
    pending: accepting || verifying || done,
  };
}
