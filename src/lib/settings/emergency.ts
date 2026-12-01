import type { Emergency, EmergencySwitch } from "@/types/settings";

/** The emergency switches (flow F7, A110). */

export const EMERGENCY_CONFIRM_TEXT = "PAUSE ALL";
export const NOTICE_MAX = 140;

export const EMERGENCY_SWITCHES: { key: EmergencySwitch; label: string; effect: string }[] = [
  {
    key: "pauseInvestments",
    label: "Pause all new investments",
    effect: "Every product stops taking money. Running investments still pay out.",
  },
  {
    key: "pauseDeposits",
    label: "Pause all deposits",
    effect: "Investors can't start a deposit. Coins that still arrive are credited.",
  },
  {
    key: "pauseWithdrawals",
    label: "Pause all withdrawals",
    effect: "Investors can't ask to withdraw. Withdrawals already approved are still sent.",
  },
];

type Switches = Pick<Emergency, EmergencySwitch>;

/** Whether this change turns any switch on: that needs "PAUSE ALL" typed as well. */
export const turnsOn = (next: Switches, current: Switches) => EMERGENCY_SWITCHES.some(({ key }) => next[key] && !current[key]);

/** Whether anything changes at all: the switches or the notice. */
export const emergencyChanged = (next: Switches & { platformNotice: string }, current: Emergency) =>
  EMERGENCY_SWITCHES.some(({ key }) => next[key] !== current[key]) || (next.platformNotice.trim() || null) !== current.platformNotice;

/** Whether any switch is on now: the page then leads with a red banner. */
export const anyOn = (e: Switches) => EMERGENCY_SWITCHES.some(({ key }) => e[key]);
