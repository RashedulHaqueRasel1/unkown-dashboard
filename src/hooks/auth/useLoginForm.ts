"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { signIn, verifyCode } from "@/actions/auth/login";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { safeRedirect } from "@/lib/auth/portal";
import type { LoginChallenge } from "@/types/auth";

/**
 * The sign-in form (flow F1): email and password, then the 6-digit code from
 * the authenticator app, then the page they wanted (only same-site paths are
 * followed). When the code step runs out of tries, it goes back to the
 * password step with the reason.
 */
export function useLoginForm(redirect: string | null = null) {
  const router = useRouter();
  const { run: runSignIn, pending: signingIn } = useServerAction(signIn);
  const { run: runVerify, pending: verifying } = useServerAction(verifyCode);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<LoginChallenge | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const res = await runSignIn({ email, password });
    if (!res.ok) {
      if (res.error.fields) return setFieldErrors(res.error.fields);
      return setError(res.error.message);
    }
    setCodeError(null);
    setChallenge(res.data);
  }

  async function submitCode(code: string) {
    if (!challenge) return;
    setCodeError(null);
    const res = await runVerify(challenge.challengeToken, code);
    if (res.ok) {
      setSignedIn(true);
      router.replace(safeRedirect(redirect));
      router.refresh();
      return;
    }
    if (res.error.restart) {
      setChallenge(null);
      setPassword("");
      return setError(res.error.message);
    }
    setCodeError(res.error.fields?.code ?? res.error.message);
  }

  return {
    email,
    setEmail,
    password,
    setPassword,
    showPassword,
    toggleShowPassword: () => setShowPassword((s) => !s),
    fieldErrors,
    error,
    handleSubmit,
    challenge,
    codeError,
    submitCode,
    backToPassword: () => {
      setChallenge(null);
      setCodeError(null);
    },
    signedIn,
    pending: signingIn || verifying || signedIn,
  };
}
