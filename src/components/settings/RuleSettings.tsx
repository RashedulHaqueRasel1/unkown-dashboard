"use client";

import { CodeStepFields } from "@/components/shared/StepUpParts";
import { useRuleChange } from "@/hooks/settings/useFeesRules";
import { RULES, formatRule } from "@/lib/settings/rules";
import { Button, Dialog, Facts, Field, Notice, Panel, TextArea, TextInput, errorProps } from "@/components/ui";
import type { RuleSettings as Rules } from "@/types/settings";

/**
 * Settings → Rules (flow F16, A109): the cancel window, the wait on a new
 * withdrawal address, when sales data is late or unusual, when companies
 * pay, and when the reserve fund counts as low.
 */
export function RuleSettings({ current }: { current: Rules }) {
  const { notice, form: f, changes } = useRuleChange(current);

  return (
    <Panel title="Rules" actions={<Button onClick={f.open}>Change rules</Button>}>
      <div className="flex flex-col gap-4">
        {notice && <Notice tone="success">{notice}</Notice>}
        <Facts items={RULES.map((r) => ({ label: r.label, value: formatRule(r.key, current[r.key]) }))} />
      </div>

      <Dialog
        open={f.isOpen}
        onClose={f.close}
        title="Change rules"
        wide
        error={f.error}
        onSubmit={f.submit}
        actions={
          <>
            <Button onClick={f.askingCode ? f.back : f.close}>{f.askingCode ? "Back" : "Cancel"}</Button>
            <Button type="submit" tone="primary" busy={f.pending} busyLabel={f.askingCode ? "Checking…" : "Saving…"} disabled={!f.askingCode && changes.length === 0}>
              {f.askingCode ? "Confirm" : "Save rules"}
            </Button>
          </>
        }
      >
        {f.askingCode ? (
          <CodeStepFields id="rules-code" form={f} />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {RULES.map((r) => (
                <Field key={r.key} id={`rules-${r.key}`} label={r.label} hint={r.hint} error={f.fieldErrors[r.key]}>
                  <TextInput
                    id={`rules-${r.key}`}
                    inputMode={r.unit === "dollars" || r.unit === "times" ? "decimal" : "numeric"}
                    value={f.values[r.key]}
                    onChange={(e) => f.setValue(r.key, e.target.value)}
                    className="tabular"
                    {...errorProps(`rules-${r.key}`, f.fieldErrors[r.key])}
                  />
                </Field>
              ))}
            </div>
            {changes.length > 0 ? (
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {changes.map((c) => (
                  <li key={c.key}>
                    {c.label}: {c.before} → <span className="font-semibold">{c.after}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-500">Change a value to save.</p>
            )}
            <Field id="rules-reason" label="Reason" hint="Goes in the audit log." error={f.fieldErrors.reason}>
              <TextArea id="rules-reason" rows={2} value={f.values.reason} onChange={(e) => f.setValue("reason", e.target.value)} {...errorProps("rules-reason", f.fieldErrors.reason)} />
            </Field>
          </>
        )}
      </Dialog>
    </Panel>
  );
}
