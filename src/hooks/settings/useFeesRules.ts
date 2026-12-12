"use client";

import { useCallback, useMemo, useState } from "react";
import { updateFees } from "@/actions/settings/fees";
import { updateRules } from "@/actions/settings/rules";
import { useStepUpForm } from "@/hooks/shared/useStepUpForm";
import { feeInput, type FeeInput } from "@/lib/settings/fees";
import { ruleChanges, ruleInput, type RuleInput } from "@/lib/settings/rules";
import { formatTime } from "@/lib/utils/format";
import type { FeeSettings, RuleSettings } from "@/types/settings";

/**
 * Settings → Fees and Rules (flow F16, A108, A109). Each change is a dialog:
 * the new values and a reason, then a fresh code.
 */

/** Opening starts again from what is saved, without the last message. */
function withFreshOpen<F extends { open: () => void }>(form: F, say: (m: string | null) => void): F {
  return {
    ...form,
    open: () => {
      say(null);
      form.open();
    },
  };
}

/** "Change fees": new rates, now or from a later day. */
export function useFeeChange(settings: FeeSettings, now: number) {
  const [notice, say] = useState<string | null>(null);
  const current = settings.current;
  const form = useStepUpForm(
    useCallback((v: FeeInput) => updateFees(v, current), [current]),
    useMemo(() => feeInput(current, now), [current, now]),
    {
      onSuccess: useCallback(
        (saved: FeeSettings) => say(saved.scheduled ? `New fees saved. They start ${formatTime(saved.scheduled.effectiveFrom)}.` : "New fees saved. They apply from now."),
        [],
      ),
    },
  );
  return { notice, form: withFreshOpen(form, say) };
}

/** "Change rules", listing what changes before it is saved. */
export function useRuleChange(current: RuleSettings) {
  const [notice, say] = useState<string | null>(null);
  const form = useStepUpForm(
    updateRules,
    useMemo(() => ruleInput(current), [current]),
    { onSuccess: useCallback(() => say("Rules saved. They apply to what starts from now."), []) },
  );
  const changes = useMemo(() => ruleChanges(form.values as RuleInput, current), [form.values, current]);
  return { notice, form: withFreshOpen(form, say), changes };
}
