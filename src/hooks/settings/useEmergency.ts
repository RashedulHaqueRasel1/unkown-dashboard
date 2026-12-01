"use client";

import { useCallback, useMemo, useState } from "react";
import { updateEmergency } from "@/actions/settings/emergency";
import { useStepUpForm } from "@/hooks/shared/useStepUpForm";
import { emergencyChanged, turnsOn } from "@/lib/settings/emergency";
import type { Emergency, EmergencySwitch } from "@/types/settings";

type Settings = Pick<Emergency, EmergencySwitch> & { platformNotice: string };

const fromCurrent = (e: Emergency): Settings => ({
  pauseInvestments: e.pauseInvestments,
  pauseDeposits: e.pauseDeposits,
  pauseWithdrawals: e.pauseWithdrawals,
  platformNotice: e.platformNotice ?? "",
});

/**
 * The emergency switches (flow F7, A110). The switches and the notice are set
 * on the page; then one dialog asks for the reason, "PAUSE ALL" when turning
 * any on, and a fresh authenticator code, on and off alike.
 */
export function useEmergency(current: Emergency) {
  const [settings, setSettings] = useState<Settings>(() => fromCurrent(current));
  const dialog = useStepUpForm(
    useCallback((v: { reason: string; confirmText: string }) => updateEmergency({ ...settings, ...v }, current), [settings, current]),
    { reason: "", confirmText: "" },
  );

  return {
    settings,
    toggle: (key: EmergencySwitch) => setSettings((s) => ({ ...s, [key]: !s[key] })),
    setNotice: (platformNotice: string) => setSettings((s) => ({ ...s, platformNotice })),
    undo: () => setSettings(fromCurrent(current)),
    changed: useMemo(() => emergencyChanged(settings, current), [settings, current]),
    turningOn: useMemo(() => turnsOn(settings, current), [settings, current]),
    dialog,
  };
}
