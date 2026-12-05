"use client";

import { useInviteForm } from "@/hooks/auth/useInviteForm";
import { groupsOfFour } from "@/lib/utils/format";
import { PASSWORD_MIN_LENGTH } from "@/lib/utils/validation";
import { Field, FormError, Icon, QrCode, SubmitButton, TextInput, errorProps } from "@/components/ui";
import type { Invite } from "@/types/auth";
import { CodeStep } from "./CodeStep";

/**
 * Accepting an invite (flow F3): check the name, choose a password, add the
 * authenticator app from the QR code, then type its first code.
 */
export function InviteForm({ token, invite }: { token: string; invite: Invite }) {
  const form = useInviteForm(token);

  if (form.setup) {
    return (
      <CodeStep
        id="invite-code"
        title="Add two-step sign-in"
        intro={
          <ol className="list-decimal space-y-1 pl-5">
            <li>Open an authenticator app on your phone, such as Google Authenticator or 1Password.</li>
            <li>Scan this QR code, or type the setup key.</li>
            <li>Enter the 6-digit code the app shows.</li>
          </ol>
        }
        buttonLabel="Finish and sign in"
        busy={form.pending}
        error={form.codeError}
        onSubmit={(code) => void form.submitCode(code)}
        beforeForm={
          <div className="mt-5 flex flex-col items-center gap-4 rounded-xl bg-sand-50 p-4 sm:flex-row sm:items-start">
            <QrCode text={form.setup.otpauthUrl} label="QR code for your authenticator app" className="shrink-0" />
            <div className="min-w-0 text-sm">
              <p className="label-mono text-ink-400">Setup key</p>
              <p className="mt-1 font-mono text-[15px] text-ink-900 tabular" aria-label={form.setup.totpSecret}>
                {groupsOfFour(form.setup.totpSecret).map((group, i) => (
                  <span key={i} className="mr-[0.5ch] inline-block whitespace-nowrap last:mr-0">
                    {group}
                  </span>
                ))}
              </p>
              <p className="mt-3 text-ink-500">Every sign-in, and every money action, asks for a code from this app.</p>
            </div>
          </div>
        }
      />
    );
  }

  const passwordError = form.fieldErrors.password;
  const confirmError = form.fieldErrors.confirm;
  const whereTo = invite.kind === "admin" ? "the Vestora admin console" : `${invite.companyName ?? "your company"} on Vestora`;

  return (
    <div>
      <h1 className="text-2xl font-semibold">Welcome, {invite.name}</h1>
      <p className="mt-2 text-[15px] leading-relaxed text-ink-500">
        {invite.invitedBy ? `${invite.invitedBy} invited you` : "You've been invited"} to {whereTo}
        {invite.companyRole ? ` as ${invite.companyRole === "owner" ? "an owner" : "a member"}` : ""}.
      </p>

      <dl className="mt-5 rounded-xl bg-sand-50 px-4 py-3 text-sm">
        <dt className="label-mono text-ink-400">Email address</dt>
        <dd className="mt-1 text-ink-900">{invite.email}</dd>
      </dl>

      <form onSubmit={form.handleSubmit} noValidate className="mt-6 space-y-5">
        {form.error && <FormError>{form.error}</FormError>}

        <Field id="invite-password" label="Choose a password" hint={`At least ${PASSWORD_MIN_LENGTH} characters.`} error={passwordError}>
          <TextInput
            id="invite-password"
            type={form.showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => form.setPassword(e.target.value)}
            className="pr-12"
            {...errorProps("invite-password", passwordError)}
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

        <Field id="invite-confirm" label="Type the password again" error={confirmError}>
          <TextInput
            id="invite-confirm"
            type={form.showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={form.confirm}
            onChange={(e) => form.setConfirm(e.target.value)}
            {...errorProps("invite-confirm", confirmError)}
          />
        </Field>

        <SubmitButton busy={form.pending} busyLabel="Saving…">
          Continue
        </SubmitButton>
      </form>
    </div>
  );
}
