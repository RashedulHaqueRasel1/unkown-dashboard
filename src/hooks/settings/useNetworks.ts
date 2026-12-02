"use client";

import { useCallback, useState } from "react";
import { updateNetwork } from "@/actions/settings/networks";
import { useStepUpForm } from "@/hooks/shared/useStepUpForm";
import { coinOn } from "@/lib/money/labels";
import { closesPair, networkInput, toNetworkChanges, type NetworkInput } from "@/lib/settings/networks";
import type { NetworkSetting } from "@/types/settings";

/**
 * Editing one coin on one network (flow F16, A95). Investors see the change
 * at once; closing deposits or withdrawals asks for a code.
 */
export function useNetworkSetting(setting: NetworkSetting) {
  const [notice, say] = useState<string | null>(null);
  const form = useStepUpForm(
    useCallback((v: NetworkInput) => updateNetwork(setting, v), [setting]),
    networkInput(setting),
    { onSuccess: useCallback((s: NetworkSetting) => say(`Saved ${coinOn(s.asset, s.network)}. Investors see it now.`), []) },
  );
  const { open } = form;
  return {
    ...form,
    notice,
    /** Whether the form as it stands pauses deposits or withdrawals for investors. */
    closing: closesPair(toNetworkChanges(form.values, setting)),
    open: useCallback(() => {
      say(null);
      open();
    }, [open]),
  };
}
