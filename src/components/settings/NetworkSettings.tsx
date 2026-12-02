"use client";

import { useNetworkSetting } from "@/hooks/settings/useNetworks";
import { coinOn } from "@/lib/money/labels";
import { limitsText, openText } from "@/lib/settings/networks";
import { Button, Checkbox, CodeInput, Dialog, Field, LocalTime, Notice, StatusBadge, TextArea, TextInput, errorProps } from "@/components/ui";
import type { NetworkSetting } from "@/types/settings";

/**
 * Coins and networks (flow F16, A94): each pair open or paused for deposits
 * and withdrawals, with its minimums and network fee. Investors see a change
 * at once on the deposit and withdraw screens.
 */
export function NetworkSettings({ settings }: { settings: NetworkSetting[] }) {
  return (
    <ul className="flex flex-col divide-y divide-ink-900/10 rounded-2xl border border-ink-900/10">
      {settings.map((s) => (
        <NetworkRow key={`${s.asset}-${s.network}`} setting={s} />
      ))}
    </ul>
  );
}

function NetworkRow({ setting: s }: { setting: NetworkSetting }) {
  const f = useNetworkSetting(s);
  const id = `net-${s.asset}-${s.network}`;
  const state = openText(s);

  return (
    <li className="flex flex-col gap-3 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium text-ink-900">{coinOn(s.asset, s.network)}</p>
          <p className="mt-1 text-sm text-ink-500 tabular">
            {limitsText(s)}
            {s.typicalMinutes !== null && ` · usually ${s.typicalMinutes} min`}
          </p>
          {s.updatedAt && (
            <p className="mt-1 text-xs text-ink-400">
              Changed {s.updatedBy ? `by ${s.updatedBy.name} ` : ""}
              <LocalTime iso={s.updatedAt} />
            </p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge tone={state === "Open" ? "success" : state === "Paused" ? "danger" : "caution"}>{state}</StatusBadge>
          <Button onClick={f.open} className="min-h-11">
            Edit
          </Button>
        </div>
      </div>
      {f.notice && <Notice tone="success">{f.notice}</Notice>}

      <Dialog
        open={f.isOpen}
        onClose={f.close}
        title={`Change ${coinOn(s.asset, s.network)}`}
        error={f.error}
        onSubmit={f.submit}
        actions={
          <>
            <Button onClick={f.askingCode ? f.back : f.close}>{f.askingCode ? "Back" : "Cancel"}</Button>
            <Button type="submit" tone={f.closing ? "danger" : "primary"} busy={f.pending} busyLabel={f.askingCode ? "Checking…" : "Saving…"}>
              {f.askingCode ? "Confirm" : f.closing ? "Save and pause" : "Save"}
            </Button>
          </>
        }
      >
        {f.askingCode ? (
          <>
            <CodeInput id={`${id}-code`} label="Code from your authenticator app" value={f.code} onChange={f.setCode} invalid={Boolean(f.codeError)} describedBy={f.codeError ? `${id}-code-error` : undefined} />
            {f.codeError && (
              <p id={`${id}-code-error`} className="text-[13px] font-medium text-danger-700">
                {f.codeError}
              </p>
            )}
          </>
        ) : (
          <>
            <div className="flex flex-col">
              <Checkbox
                label="Deposits open"
                hint="Investors can get an address and send coins on this network."
                checked={f.values.depositsOpen}
                onChange={(e) => f.setValue("depositsOpen", e.target.checked)}
              />
              <Checkbox
                label="Withdrawals open"
                hint="Investors can withdraw and add addresses on this network."
                checked={f.values.withdrawalsOpen}
                onChange={(e) => f.setValue("withdrawalsOpen", e.target.checked)}
              />
            </div>
            {f.closing && <Notice tone="caution">Investors see this network as paused as soon as you save. Coins already on their way are still credited.</Notice>}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field id={`${id}-min-in`} label="Smallest deposit ($)" hint="Less than this is never credited or returned." error={f.fieldErrors.minDepositCents}>
                <TextInput
                  id={`${id}-min-in`}
                  inputMode="decimal"
                  value={f.values.minDeposit}
                  onChange={(e) => f.setValue("minDeposit", e.target.value)}
                  className="tabular"
                  {...errorProps(`${id}-min-in`, f.fieldErrors.minDepositCents)}
                />
              </Field>
              <Field id={`${id}-min-out`} label="Smallest withdrawal ($)" error={f.fieldErrors.minWithdrawalCents}>
                <TextInput
                  id={`${id}-min-out`}
                  inputMode="decimal"
                  value={f.values.minWithdrawal}
                  onChange={(e) => f.setValue("minWithdrawal", e.target.value)}
                  className="tabular"
                  {...errorProps(`${id}-min-out`, f.fieldErrors.minWithdrawalCents)}
                />
              </Field>
              <Field id={`${id}-fee`} label="Network fee ($)" hint="The investor pays it on every withdrawal on this network." error={f.fieldErrors.networkFeeCents}>
                <TextInput
                  id={`${id}-fee`}
                  inputMode="decimal"
                  value={f.values.networkFee}
                  onChange={(e) => f.setValue("networkFee", e.target.value)}
                  className="tabular"
                  {...errorProps(`${id}-fee`, f.fieldErrors.networkFeeCents)}
                />
              </Field>
              <Field id={`${id}-minutes`} label="Usually takes (minutes)" hint="Shown on the deposit screen. Blank to say nothing." error={f.fieldErrors.typicalMinutes}>
                <TextInput
                  id={`${id}-minutes`}
                  inputMode="numeric"
                  value={f.values.typicalMinutes}
                  onChange={(e) => f.setValue("typicalMinutes", e.target.value)}
                  className="tabular"
                  {...errorProps(`${id}-minutes`, f.fieldErrors.typicalMinutes)}
                />
              </Field>
            </div>
            <Field id={`${id}-reason`} label="Reason" hint="Goes in the audit log." error={f.fieldErrors.reason}>
              <TextArea id={`${id}-reason`} rows={2} value={f.values.reason} onChange={(e) => f.setValue("reason", e.target.value)} {...errorProps(`${id}-reason`, f.fieldErrors.reason)} />
            </Field>
          </>
        )}
      </Dialog>
    </li>
  );
}
