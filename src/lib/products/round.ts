import { formatCents } from "@/lib/utils/format";
import { fromZoneInput, toZoneInput, zoneDay } from "@/lib/utils/time";
import type { FundingModel, Plan, ProductAdmin, RoundSlot } from "@/types/products";

/**
 * Funding rounds (03, "Funding rounds"): the form's round fields, checked and
 * turned into the API's `round` object, the money preview, and the phases the
 * product page shows. Pure, so the form, the hook and the action share them.
 */

export const ROUND_SLOTS: RoundSlot[] = [4, 8, 12, 16, 24];
/** A slot's result: a total loss is -100, the API allows up to +1000. */
export const RATE_MIN = -100;
export const RATE_MAX = 1000;
/** Investors can cancel a round investment this long after making it. */
export const ROUND_CANCEL_MINUTES = 5;
/** A High risk slot's range investors see, in x: 0x loses it all, 1x gets the money back, 4x turns $100 into $400. */
export const X_MIN = 0;
export const X_MAX = 1 + RATE_MAX / 100;
/** A product shows up to this many images; the first is the cover. */
export const MAX_IMAGES = 6;

/** Classic was removed: every product is a funding round. */
export const FUNDING_MODELS: {
  value: FundingModel;
  label: string;
  hint: string;
}[] = [
  {
    value: "round",
    label: "Funding round",
    hint: "One project with set dates and one plan, Low risk or High risk.",
  },
];

export const ROUND_PLANS: { value: Plan; label: string; hint: string }[] = [
  {
    value: "low_risk",
    label: "Low risk, fixed return",
    hint: "Investors see a range, like 7% to 10%. Everyone gets your real percent on the payout day. The reserve fund pays if you can't.",
  },
  {
    value: "high_risk",
    label: "High risk, slots",
    hint: "Investors pick a 4 to 24 hour slot and see its range, like 0x to 4x. You set each slot's result and reason now; they learn both when the slot ends.",
  },
];

export const slotLabel = (h: number) => `${h} hours`;

/** The round's fields as typed. Money in dollars, dates "YYYY-MM-DDTHH:mm" in Bangladesh time, percents as text. */
export type RoundInput = {
  fundingModel: FundingModel;
  ownContribution: string;
  fixedReturn: string;
  /** Low risk: the range investors see. */
  returnMin: string;
  returnMax: string;
  slotHours: RoundSlot[];
  /** Each open slot's result, by hours. */
  slotRates: Record<string, string>;
  /** Each open slot's range investors see, in x, and the reason shown at payout, by hours. */
  slotMinX: Record<string, string>;
  slotMaxX: Record<string, string>;
  slotReasons: Record<string, string>;
  workEndsAt: string;
  payoutAt: string;
};

export const emptyRound = (): RoundInput => ({
  fundingModel: "round",
  ownContribution: "",
  fixedReturn: "",
  returnMin: "",
  returnMax: "",
  slotHours: [],
  slotRates: {},
  slotMinX: {},
  slotMaxX: {},
  slotReasons: {},
  workEndsAt: "",
  payoutAt: "",
});

const text = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(n));

export function roundToInput(p: Pick<ProductAdmin, "fundingModel" | "round">): RoundInput {
  const r = p.round;
  if (!r) return { ...emptyRound(), fundingModel: p.fundingModel };
  return {
    fundingModel: p.fundingModel,
    ownContribution: r.ownContributionCents === null ? "" : String(r.ownContributionCents / 100),
    fixedReturn: text(r.fixedReturnPercent),
    returnMin: text(r.returnMinPercent),
    returnMax: text(r.returnMaxPercent),
    slotHours: r.slotHours,
    slotRates: Object.fromEntries(r.slotRates.map((s) => [String(s.slotHours), String(s.percent)])),
    slotMinX: Object.fromEntries(r.slotTerms.map((s) => [String(s.slotHours), String(s.minX)])),
    slotMaxX: Object.fromEntries(r.slotTerms.map((s) => [String(s.slotHours), String(s.maxX)])),
    slotReasons: Object.fromEntries(r.slotTerms.map((s) => [String(s.slotHours), s.reason])),
    workEndsAt: toZoneInput(r.workEndsAt),
    payoutAt: toZoneInput(r.payoutAt),
  };
}

/** A typed number: `null` when empty, `NaN` when it isn't one. */
function decimal(value: string): number | null {
  const t = value.trim();
  if (!t) return null;
  return /^-?\d+(\.\d{1,2})?$/.test(t) ? Number(t) : NaN;
}

function dollars(value: string): number | null {
  const t = value.trim().replace(/[,$\s]/g, "");
  if (!t) return null;
  return /^\d+(\.\d{1,2})?$/.test(t) ? Math.round(Number(t) * 100) : NaN;
}

const utc = fromZoneInput;

/** The open slots' results, in slot order; a slot with nothing typed is left out. */
export function parseRates(input: Pick<RoundInput, "slotHours" | "slotRates">) {
  return ROUND_SLOTS.filter((h) => input.slotHours.includes(h)).flatMap((h) => {
    const v = decimal(input.slotRates[String(h)] ?? "");
    return v === null ? [] : [{ slotHours: h, percent: v }];
  });
}

/** The open slots' ranges and reasons, in slot order; a slot without both ends is left out. */
export function parseTerms(input: Pick<RoundInput, "slotHours" | "slotMinX" | "slotMaxX" | "slotReasons">) {
  return ROUND_SLOTS.filter((h) => input.slotHours.includes(h)).flatMap((h) => {
    const minX = decimal(input.slotMinX[String(h)] ?? "");
    const maxX = decimal(input.slotMaxX[String(h)] ?? "");
    if (minX === null || maxX === null || Number.isNaN(minX) || Number.isNaN(maxX)) return [];
    return [{ slotHours: h, minX, maxX, reason: (input.slotReasons[String(h)] ?? "").trim() }];
  });
}

/** Whether a slot's result sits inside its range: +300% is 4x. */
export const percentInX = (percent: number, minX: number, maxX: number) => {
  const x = 1 + percent / 100;
  return x >= minX - 1e-9 && x <= maxX + 1e-9;
};

/**
 * While typing a slot's result: a part-typed number ("-", "12.") is fine, but
 * nothing below -100 (an investor never loses more than they put in) or above 1000.
 */
export function acceptsSlotRate(text: string): boolean {
  const t = text.trim();
  if (t === "" || t === "-") return true;
  if (!/^-?\d+(\.\d{0,2})?$/.test(t)) return false;
  const n = Number(t.endsWith(".") ? t.slice(0, -1) : t);
  return n >= RATE_MIN && n <= RATE_MAX;
}

/** Beside a slot's result: what it is in x, and that -100 is the most anyone loses. */
export function slotRateHint(text: string): string | null {
  const v = decimal(text);
  if (v === null || Number.isNaN(v)) return null;
  if (v <= RATE_MIN) return "= 0x: loses all they put in, never more";
  return `= ${Math.round((1 + v / 100) * 100) / 100}x`;
}

/** "0x to 4x" */
export const xRange = (minX: number, maxX: number) => `${minX}x to ${maxX}x`;

/**
 * Problems with the round fields, by API path. Empty fields are fine for a
 * draft; what review needs is in `roundMissing`. `plans` is the form's plans.
 */
export function roundErrors(input: RoundInput, plans: Plan[], endsAt: string): Record<string, string> {
  const e: Record<string, string> = {};
  if (input.fundingModel !== "round") return e;
  if (plans.length > 1) e.plans = "A funding round uses one plan. Choose Low risk or High risk.";
  const own = dollars(input.ownContribution);
  if (Number.isNaN(own)) e["round.ownContributionCents"] = "Enter an amount in dollars, like 20,000.";
  const fixed = decimal(input.fixedReturn);
  if (Number.isNaN(fixed)) e["round.fixedReturnPercent"] = "Enter a percent, like 6.5.";
  else if (fixed !== null && !(fixed > 0 && fixed <= RATE_MAX)) e["round.fixedReturnPercent"] = "Enter a percent above 0, up to 1000.";
  const lo = decimal(input.returnMin);
  const hi = decimal(input.returnMax);
  if (Number.isNaN(lo) || Number.isNaN(hi) || (lo !== null && !(lo >= 0 && lo <= RATE_MAX)) || (hi !== null && !(hi >= 0 && hi <= RATE_MAX)))
    e["round.returnMinPercent"] = "Enter each end as a percent, like 7 and 10.";
  else if (lo !== null && hi !== null && lo > hi) e["round.returnMinPercent"] = "The lowest can't be above the highest.";
  else if (lo !== null && hi !== null && fixed !== null && !Number.isNaN(fixed) && (fixed < lo || fixed > hi))
    e["round.fixedReturnPercent"] = `Keep the return inside the range investors see (${lo}% to ${hi}%).`;
  for (const h of input.slotHours) {
    const v = decimal(input.slotRates[String(h)] ?? "");
    if (Number.isNaN(v) || (v !== null && !(v >= RATE_MIN && v <= RATE_MAX))) {
      e["round.slotRates"] = `Enter each slot's result from ${RATE_MIN} to ${RATE_MAX}%, like 5 or -20.`;
      break;
    }
  }
  for (const h of input.slotHours) {
    const k = String(h);
    const minX = decimal(input.slotMinX[k] ?? "");
    const maxX = decimal(input.slotMaxX[k] ?? "");
    const rate = decimal(input.slotRates[k] ?? "");
    const bad = (v: number | null) => Number.isNaN(v) || (v !== null && !(v >= X_MIN && v <= X_MAX));
    if (bad(minX) || bad(maxX)) e["round.slotTerms"] = `Enter each range end from ${X_MIN}x to ${X_MAX}x, like 0 and 4.`;
    else if (minX !== null && maxX !== null && minX > maxX) e["round.slotTerms"] = `${slotLabel(h)}: the lowest can't be above the highest.`;
    else if (minX !== null && maxX !== null && rate !== null && !Number.isNaN(rate) && !percentInX(rate, minX, maxX))
      e["round.slotTerms"] = `${slotLabel(h)}: the result must be inside ${xRange(minX, maxX)} (${formatPercent(rate)} is ${Math.round((1 + rate / 100) * 100) / 100}x).`;
    else if ((input.slotReasons[k] ?? "").length > 500) e["round.slotTerms"] = "Keep each reason under 500 characters.";
    if (e["round.slotTerms"]) break;
  }
  const work = input.workEndsAt.trim() ? utc(input.workEndsAt) : null;
  const pay = input.payoutAt.trim() ? utc(input.payoutAt) : null;
  const end = endsAt.trim() ? utc(endsAt) : null;
  if (input.workEndsAt.trim() && !work) e["round.workEndsAt"] = "Choose a date and time.";
  else if (work && end && work <= end) e["round.workEndsAt"] = "The work must end after funding closes.";
  if (input.payoutAt.trim() && !pay) e["round.payoutAt"] = "Choose a date and time.";
  else if (pay && work && pay < work) e["round.payoutAt"] = "Pay out on or after the day the work ends.";
  return e;
}

/** The API's `round` object (A35, A37) from the form. Only the chosen plan's fields are sent. */
export function roundChanges(input: RoundInput, plans: Plan[]) {
  const low = plans[0] === "low_risk";
  const own = dollars(input.ownContribution);
  const fixed = decimal(input.fixedReturn);
  const lo = decimal(input.returnMin);
  const hi = decimal(input.returnMax);
  return {
    ownContributionCents: Number.isNaN(own) ? null : own,
    fixedReturnPercent: low && !Number.isNaN(fixed) ? fixed : null,
    returnMinPercent: low && !Number.isNaN(lo) ? lo : null,
    returnMaxPercent: low && !Number.isNaN(hi) ? hi : null,
    slotHours: low ? [] : ROUND_SLOTS.filter((h) => input.slotHours.includes(h)),
    slotRates: low ? [] : parseRates(input),
    slotTerms: low ? [] : parseTerms(input),
    workEndsAt: low && input.workEndsAt.trim() ? utc(input.workEndsAt) : null,
    payoutAt: low && input.payoutAt.trim() ? utc(input.payoutAt) : null,
  };
}

/** What a round still needs before review (A38), by API path. The API checks again. */
/** `roundMissing` for what is typed in the form, so the checklist follows the inputs before saving. */
export function roundMissingInput(input: RoundInput, plans: Plan[]): Record<string, string> {
  const m: Record<string, string> = {};
  if (input.fundingModel !== "round") return m;
  if (plans.length !== 1) {
    m.plans = "Choose one plan: Low risk or High risk.";
    return m;
  }
  if (plans[0] === "low_risk") {
    if (!input.fixedReturn.trim()) m["round.fixedReturnPercent"] = "Set the fixed return.";
    if (!input.returnMin.trim() || !input.returnMax.trim()) m["round.returnMinPercent"] = "Set the range investors see.";
    if (!input.workEndsAt.trim()) m["round.workEndsAt"] = "Choose when the work ends.";
    if (!input.payoutAt.trim()) m["round.payoutAt"] = "Choose the payout day.";
  } else if (!input.slotHours.length) m["round.slotHours"] = "Open at least one slot.";
  else if (input.slotHours.some((h) => !(input.slotRates[String(h)] ?? "").trim())) m["round.slotRates"] = "Set the result for every open slot.";
  else if (input.slotHours.some((h) => !(input.slotMinX[String(h)] ?? "").trim() || !(input.slotMaxX[String(h)] ?? "").trim()))
    m["round.slotTerms"] = "Set the range investors see for every open slot.";
  return m;
}

export function roundMissing(p: Pick<ProductAdmin, "plans" | "round">): Record<string, string> {
  const m: Record<string, string> = {};
  const r = p.round;
  if (p.plans.length !== 1) {
    m.plans = "Choose one plan: Low risk or High risk.";
    return m;
  }
  if (p.plans[0] === "low_risk") {
    if (!r?.fixedReturnPercent) m["round.fixedReturnPercent"] = "Set the fixed return.";
    if (r?.returnMinPercent == null || r?.returnMaxPercent == null) m["round.returnMinPercent"] = "Set the range investors see.";
    if (!r?.workEndsAt) m["round.workEndsAt"] = "Choose when the work ends.";
    if (!r?.payoutAt) m["round.payoutAt"] = "Choose the payout day.";
  } else {
    if (!r?.slotHours.length) m["round.slotHours"] = "Open at least one slot.";
    else if (r.slotHours.some((h) => !r.slotRates.some((s) => s.slotHours === h))) m["round.slotRates"] = "Set the result for every open slot.";
    else if (r.slotHours.some((h) => !r.slotTerms.some((s) => s.slotHours === h))) m["round.slotTerms"] = "Set the range investors see for every open slot.";
  }
  return m;
}

/* -------------------------------- preview -------------------------------- */

/** Cents with a percent on top; profit and loss both round toward zero, like the API. */
export const withPercent = (cents: number, percent: number) => cents + Math.trunc((cents * Math.round(percent * 100)) / 10_000);

/**
 * The numbers beside the form: own money plus the target, what the company
 * pays back if it is all raised, and what $1,000 becomes.
 */
export function roundPreview(input: RoundInput, plans: Plan[], targetDollars: string) {
  const own = dollars(input.ownContribution);
  const target = dollars(targetDollars);
  const fixed = decimal(input.fixedReturn);
  const lo = decimal(input.returnMin);
  const hi = decimal(input.returnMax);
  const ok = (n: number | null): n is number => n !== null && !Number.isNaN(n);
  const low = plans[0] !== "high_risk";
  const terms = parseTerms(input);
  return {
    ownCents: ok(own) ? own : null,
    targetCents: ok(target) ? target : null,
    totalCents: ok(own) && ok(target) ? own + target : null,
    repayCents: low && ok(target) && ok(fixed) ? withPercent(target, fixed) : null,
    exampleCents: low && ok(fixed) ? withPercent(100_000, fixed) : null,
    /** What investors see: $1,000 becomes this much at each end of the range. */
    rangeCents: low && ok(lo) && ok(hi) ? { lo, hi, minCents: withPercent(100_000, lo), maxCents: withPercent(100_000, hi) } : null,
    slots: low
      ? []
      : parseRates(input).map((s) => {
          const t = terms.find((x) => x.slotHours === s.slotHours);
          return { ...s, exampleCents: withPercent(100_000, s.percent), minX: t?.minX ?? null, maxX: t?.maxX ?? null };
        }),
  };
}

export const formatPercent = (p: number) => `${p > 0 ? "+" : ""}${p}%`;
export const exampleLine = (cents: number) => `${formatCents(100_000)} → ${formatCents(cents)}`;

/* --------------------------------- phases -------------------------------- */

export type PhaseState = "done" | "now" | "next";
export type Phase = {
  key: string;
  label: string;
  from: string | null;
  to: string | null;
  state: PhaseState;
  note: string;
};

/**
 * A round's steps for the product page, oldest first (03, "Funding rounds").
 * Low risk: raise, send to the company, work, pay back, pay out.
 * High risk: raise while slots run; each slot pays when it ends.
 */
export function roundPhases(p: Pick<ProductAdmin, "plans" | "round" | "campaign" | "proposedCampaign">, now: number): Phase[] {
  const terms = p.campaign ?? p.proposedCampaign;
  const r = p.round;
  const at = (iso: string | null) => (iso ? Date.parse(iso) : null);
  const state = (from: number | null, to: number | null, done?: boolean): PhaseState => (done || (to !== null && now >= to) ? "done" : from !== null && now >= from ? "now" : "next");
  const start = at(terms.startsAt);
  const end = at(terms.endsAt);
  if (p.plans[0] === "high_risk") {
    return [
      {
        key: "raise",
        label: "Raising and slots",
        from: terms.startsAt,
        to: terms.endsAt,
        state: state(start, end),
        note: "Each investment runs its slot from the moment it is made.",
      },
      {
        key: "payout",
        label: "Slots pay out",
        from: terms.startsAt,
        to: null,
        state: end !== null && now >= end && (r?.money?.runningCents ?? 0) === 0 ? "done" : start !== null && now >= start ? "now" : "next",
        note: "Paid when each slot ends, at the result locked when it began.",
      },
    ];
  }
  const work = at(r?.workEndsAt ?? null);
  const pay = at(r?.payoutAt ?? null);
  const m = r?.money;
  const sent = (m?.releasedCents ?? 0) > 0;
  const repaid = !!m && m.owedCents > 0 && m.shortCents === 0 && sent;
  return [
    {
      key: "raise",
      label: "Raising",
      from: terms.startsAt,
      to: terms.endsAt,
      state: state(start, end),
      note: "Investors can cancel for 5 minutes after investing.",
    },
    {
      key: "send",
      label: "Sent to the company",
      from: m?.releasedAt ?? null,
      to: null,
      state: sent ? "done" : end !== null && now >= end ? "now" : "next",
      note: "An admin records the money sent from the round.",
    },
    {
      key: "work",
      label: "Work",
      from: terms.endsAt,
      to: r?.workEndsAt ?? null,
      state: state(end, work),
      note: "The company puts the money to work.",
    },
    {
      key: "repay",
      label: "Paid back",
      from: null,
      to: r?.payoutAt ?? null,
      state: repaid ? "done" : work !== null && now >= work ? "now" : "next",
      note: "The company pays the amount raised plus the fixed return.",
    },
    {
      key: "payout",
      label: "Payout",
      from: r?.payoutAt ?? null,
      to: null,
      state: pay !== null && now >= pay ? "done" : "next",
      note: "Everyone is paid on this day. The reserve fund covers what the company hasn't paid.",
    },
  ];
}

/* ------------------------------ money forms ------------------------------ */

/**
 * Cash between the admin and the company (09, "Round money"). A125 "Pay": the
 * admin pays the company. A126 "Add dollars": the company gives the admin cash.
 * No crypto: an amount, a date and a note.
 */
export type RoundMoneyInput = { amount: string; reference: string; receivedOn: string; reason: string };
export type RoundMoneyKind = "release" | "repayment";

export const emptyRoundMoney = (now: number): RoundMoneyInput => ({ amount: "", reference: "", receivedOn: zoneDay(now), reason: "" });

/** Problems with the form, before any code is asked for. The reason is checked with the other actions' rule. */
export function roundMoneyErrors(kind: RoundMoneyKind, input: RoundMoneyInput, now: number): Record<string, string> {
  const e: Record<string, string> = {};
  const cents = dollars(input.amount);
  if (cents === null || Number.isNaN(cents) || cents <= 0) e.amount = "Write an amount in dollars, like 30,000.";
  if (input.reference.trim().length > 200) e.reference = "Keep the note under 200 characters.";
  {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(input.receivedOn) || Number.isNaN(Date.parse(`${input.receivedOn}T00:00:00Z`))) e.receivedOn = "Choose a date.";
    else if (input.receivedOn > zoneDay(now)) e.receivedOn = "This date is in the future.";
  }
  return e;
}

export function toRoundMoney(kind: RoundMoneyKind, input: RoundMoneyInput) {
  const body = {
    amountCents: dollars(input.amount) ?? 0,
    reference: input.reference.trim() || null,
    ...(input.reason.trim() ? { reason: input.reason.trim() } : {}),
  };
  return kind === "repayment" ? { ...body, receivedAt: `${input.receivedOn}T00:00:00Z` } : body;
}

export const ROUND_MONEY: Record<RoundMoneyKind, { title: string; button: string; done: string }> = {
  release: { title: "Pay the company (cash)", button: "Pay", done: "Recorded: the admin paid the company." },
  repayment: { title: "Add dollars from the company (cash)", button: "Add dollars", done: "Recorded: the company gave the admin cash." },
};
