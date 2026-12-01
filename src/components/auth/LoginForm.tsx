"use client";

import { useSearchParams } from "next/navigation";
import { useLoginForm } from "@/hooks/auth/useLoginForm";
import { Field, FormError, Icon, SubmitButton, TextInput, errorProps } from "@/components/ui";
import { CodeStep } from "./CodeStep";

export function LoginFormWithParams() {
  return <LoginForm redirect={useSearchParams().get("redirect")} />;
}

/** Sign-in (flow F1): email and password, then the code from the authenticator app. */
export function LoginForm({ redirect = null }: { redirect?: string | null }) {
  const form = useLoginForm(redirect);

  if (form.challenge) {
    return (
      <CodeStep
        id="login-code"
        title="Enter your code"
        intro="Open your authenticator app and enter the 6-digit code for Vestora."
        buttonLabel="Sign in"
        busy={form.pending}
        error={form.codeError}
        onSubmit={(code) => void form.submitCode(code)}
        before={
          <button
            type="button"
            onClick={form.backToPassword}
            className="-ml-2 mb-4 inline-flex h-11 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-ink-500 hover:text-ink-900"
          >
            <Icon name="arrowRight" className="size-4 rotate-180" />
            Back
          </button>
        }
      />
    );
  }

  const emailError = form.fieldErrors.email;
  const passwordError = form.fieldErrors.password;

  return (
    <div>
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <p className="mt-2 text-[15px] text-ink-500">Use the email address your invite was sent to.</p>

      <form onSubmit={form.handleSubmit} noValidate className="mt-6 space-y-5">
        {form.error && <FormError>{form.error}</FormError>}

        <Field id="login-email" label="Email address" error={emailError}>
          <TextInput
            id="login-email"
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={form.email}
            onChange={(e) => form.setEmail(e.target.value)}
            {...errorProps("login-email", emailError)}
          />
        </Field>

        <Field id="login-password" label="Password" error={passwordError}>
          <TextInput
            id="login-password"
            type={form.showPassword ? "text" : "password"}
            autoComplete="current-password"
            value={form.password}
            onChange={(e) => form.setPassword(e.target.value)}
            className="pr-12"
            {...errorProps("login-password", passwordError)}
          />
          <button
            type="button"
            onClick={form.toggleShowPassword}
            aria-label={form.showPassword ? "Hide password" : "Show password"}
            className="absolute top-1/2 right-1 flex size-11 -translate-y-1/2 items-center justify-center rounded-lg text-ink-400 hover:text-ink-900"
          >
            <Icon name={form.showPassword ? "eyeOff" : "eye"} className="size-5" />
          </button>
        </Field>

        <SubmitButton busy={form.pending} busyLabel="Checking…">
          Continue
        </SubmitButton>
      </form>

      <p className="mt-6 border-t border-ink-900/10 pt-5 text-sm text-ink-500">
        Lost your authenticator app? Ask an admin to reset your two-step sign-in.
      </p>
    </div>
  );
}
