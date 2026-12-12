import { formatCents, parseDollarsToCents } from "@/lib/utils/format";
import type { RuleKey, RuleSettings } from "@/types/settings";

/**
 * Settings → Rules (flow F16, A109). Each rule applies to what starts after
 * the change: a new cancel window only to new investments. Pure checks, safe
 * in the browser; the action checks again. The limits here only catch
 * typing mistakes; the API has the last word.
 */

type Rule = { key: RuleKey; label: string; hint: string; unit: "minutes" | "hours" | "days" | "times" | "dollars"; min: number; max: number };

export const RULES: Rule[] = [
  { key: "cancelWindowMinutes", label: "Time to cancel an investment", hint: "From when the investor invests. New investments only.", unit: "minutes", min: 0, max: 1440 },
  { key: "addressCoolingOffHours", label: "Wait before a new withdrawal address works", hint: "From when the investor confirms it. 0 means right away.", unit: "hours", min: 0, max: 168 },
  { key: "newAddressEveryHours", label: "An investor can add one new withdrawal address every", hint: "Removed addresses count too. 0 means no limit.", unit: "hours", min: 0, max: 168 },
  { key: "dataLateAfterMinutes", label: "Sales data is late after", hint: "From the end of a period. The company is emailed at most once a day.", unit: "minutes", min: 5, max: 1440 },
  { key: "unusualValueFactor", label: "Flag a sales figure as unusual at", hint: "Times the product's usual figure.", unit: "times", min: 1.1, max: 100 },
  { key: "companyPaymentDueDays", label: "Companies pay their profit share within", hint: "Days after a period ends.", unit: "days", min: 1, max: 90 },
  { key: "reserveAlertBelowCents", label: "Warn every admin when the reserve fund is under", hint: "In dollars.", unit: "dollars", min: 0, max: Number.MAX_SAFE_INTEGER },
];

export type RuleInput = Record<RuleKey, string> & { reason: string };

const dollars = (cents: number) => formatCents(cents).replace("$", "");

/** The form, filled with the rules now. */
export function ruleInput(current: RuleSettings): RuleInput {
  const input = { reason: "" } as RuleInput;
  for (const r of RULES) input[r.key] = r.unit === "dollars" ? dollars(current[r.key]) : String(current[r.key]);
  return input;
}

/** "15 minutes", "3 times", "$10,000.00". */
export function formatRule(key: RuleKey, value: number): string {
  const rule = RULES.find((r) => r.key === key)!;
  if (rule.unit === "dollars") return formatCents(value);
  const unit = value === 1 ? rule.unit.slice(0, -1) : rule.unit;
  return `${value} ${unit}`;
}

/** The number a field means, in the API's unit (cents for money), or null. */
function parseRule(rule: Rule, text: string): number | null {
  if (rule.unit === "dollars") return parseDollarsToCents(text);
  const clean = text.trim();
  const pattern = rule.unit === "times" ? /^\d+(\.\d)?$/ : /^\d+$/;
  if (!pattern.test(clean)) return null;
  const value = Number(clean);
  return value >= rule.min && value <= rule.max ? value : null;
}

export function ruleErrors(input: RuleInput): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const r of RULES) {
    if (parseRule(r, input[r.key] ?? "") !== null) continue;
    errors[r.key] =
      r.unit === "dollars"
        ? "Write an amount in dollars, like 10,000."
        : r.unit === "times"
          ? `Write a number from ${r.min} to ${r.max}, like 3.`
          : `Write a whole number of ${r.unit} from ${r.min} to ${r.max}.`;
  }
  return errors;
}

/** A109's body, without the reason. */
export function toRules(input: RuleInput): RuleSettings {
  const out = {} as RuleSettings;
  for (const r of RULES) out[r.key] = parseRule(r, input[r.key] ?? "") ?? 0;
  return out;
}

/** What the form changes, for the confirm step: "Time to cancel: 15 minutes → 30 minutes". */
export function ruleChanges(input: RuleInput, current: RuleSettings): { key: RuleKey; label: string; before: string; after: string }[] {
  const next = toRules(input);
  return RULES.filter((r) => parseRule(r, input[r.key] ?? "") !== null && next[r.key] !== current[r.key]).map((r) => ({
    key: r.key,
    label: r.label,
    before: formatRule(r.key, current[r.key]),
    after: formatRule(r.key, next[r.key]),
  }));
}
