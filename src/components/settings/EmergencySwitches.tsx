"use client";

import { useEmergency } from "@/hooks/settings/useEmergency";
import { EMERGENCY_CONFIRM_TEXT, EMERGENCY_SWITCHES, NOTICE_MAX, anyOn } from "@/lib/settings/emergency";
import { Button, Checkbox, CodeInput, Dialog, Field, LocalTime, Notice, Panel, TextArea, TextInput, errorProps } from "@/components/ui";
import type { Emergency } from "@/types/settings";

/**
 * Settings → Emergency (flow F7, A110): stop every new investment, deposit
 * or withdrawal at once, with a message on every investor screen. Each change
 * asks for a reason and a fresh code; turning a switch on also asks for
 * "PAUSE ALL".
 */
export function EmergencySwitches({ current }: { current: Emergency }) {
  const e = useEmergency(current);
  const { dialog } = e;

  return (
    <Panel title="Emergency">
      {anyOn(current) ? (
        <Notice tone="caution">
          <span className="font-semibold">An emergency switch is on.</span>
          {current.changedBy && current.changedAt && (
            <>
              {" "}
              {current.changedBy.name} changed it <LocalTime iso={current.changedAt} />
              {current.reason && `: “${current.reason}”`}
            </>
          )}
        </Notice>
      ) : (
        <p className="text-sm text-ink-500">For when something is wrong: a suspected hack, a payment provider down, a legal notice. Running investments always pay out.</p>
      )}

      <div className="mt-4 flex flex-col divide-y divide-ink-900/10 border-y border-ink-900/10">
        {EMERGENCY_SWITCHES.map((s) => (
          <Checkbox key={s.key} className="py-3" label={<span className="font-semibold text-ink-900">{s.label}</span>} hint={s.effect} checked={e.settings[s.key]} onChange={() => e.toggle(s.key)} />
        ))}
      </div>

      <Field
        id="emergency-notice"
        label="Message to investors (optional)"
        hint={`Shown at the top of every screen in the investor app while set, for example “New investments are paused for maintenance. Your money is safe.” ${e.settings.platformNotice.length} of ${NOTICE_MAX} characters.`}
        className="mt-5"
      >
        <TextInput
          id="emergency-notice"
          value={e.settings.platformNotice}
          maxLength={NOTICE_MAX}
          onChange={(ev) => e.setNotice(ev.target.value)}
        />
      </Field>

      <div className="mt-5 flex flex-wrap justify-end gap-2">
        {e.changed && <Button onClick={e.undo}>Undo changes</Button>}
        <Button tone={e.turningOn ? "danger" : "primary"} disabled={!e.changed} onClick={dialog.open}>
          Save emergency settings
        </Button>
      </div>

      <Dialog
        open={dialog.isOpen}
        onClose={dialog.close}
        title={e.turningOn ? "Turn on an emergency switch?" : "Change the emergency settings?"}
        error={dialog.error}
        onSubmit={dialog.submit}
        actions={
          <>
            <Button onClick={dialog.askingCode ? dialog.back : dialog.close}>{dialog.askingCode ? "Back" : "Cancel"}</Button>
            <Button type="submit" tone={e.turningOn ? "danger" : "primary"} busy={dialog.pending} busyLabel="Saving…">
              {dialog.askingCode ? "Confirm" : "Save"}
            </Button>
          </>
        }
      >
        {dialog.askingCode ? (
          <>
            <CodeInput id="emergency-code" label="Code from your authenticator app" value={dialog.code} onChange={dialog.setCode} invalid={Boolean(dialog.codeError)} />
            {dialog.codeError && <p className="text-[13px] font-medium text-danger-700">{dialog.codeError}</p>}
          </>
        ) : (
          <>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {EMERGENCY_SWITCHES.filter((s) => e.settings[s.key] !== current[s.key]).map((s) => (
                <li key={s.key}>
                  {s.label}: <span className="font-semibold">{e.settings[s.key] ? "on" : "off"}</span>
                </li>
              ))}
              {(e.settings.platformNotice.trim() || null) !== current.platformNotice && <li>Message to investors: {e.settings.platformNotice.trim() ? "changed" : "removed"}</li>}
              <li>Every admin is emailed.</li>
            </ul>
            <Field id="emergency-reason" label="Reason" hint="Goes in the audit log and the email." error={dialog.fieldErrors.reason}>
              <TextArea id="emergency-reason" rows={3} value={dialog.values.reason} onChange={(ev) => dialog.setValue("reason", ev.target.value)} {...errorProps("emergency-reason", dialog.fieldErrors.reason)} />
            </Field>
            {e.turningOn && (
              <Field id="emergency-confirm" label={`Type ${EMERGENCY_CONFIRM_TEXT} to confirm`} error={dialog.fieldErrors.confirmText}>
                <TextInput id="emergency-confirm" value={dialog.values.confirmText} autoComplete="off" onChange={(ev) => dialog.setValue("confirmText", ev.target.value)} {...errorProps("emergency-confirm", dialog.fieldErrors.confirmText)} />
              </Field>
            )}
          </>
        )}
      </Dialog>
    </Panel>
  );
}
