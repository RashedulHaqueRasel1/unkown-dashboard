"use server";

import { invalid } from "@/lib/api/errors";
import { ruleSettings } from "@/lib/api/schemas/settings";
import { apiWrite, reasonError } from "@/lib/api/write";
import { RULES, ruleErrors, toRules, type RuleInput } from "@/lib/settings/rules";
import { asText } from "@/lib/utils/validation";
import type { RuleSettings } from "@/types/settings";
import type { ActionResult } from "@/types/shared";

const SHAPE = Object.fromEntries([...RULES.map((r) => [r.key, ""]), ["reason", ""]]) as RuleInput;

/** A109. Changes the platform rules. Needs a reason and a fresh code. */
export async function updateRules(input: RuleInput): Promise<ActionResult<RuleSettings>> {
  const safe = asText(input, SHAPE);
  const fields = ruleErrors(safe);
  const reason = reasonError(safe.reason);
  if (reason) fields.reason = reason;
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite("/admin/settings/rules", "PUT", { ...toRules(safe), reason: safe.reason.trim() }, ruleSettings, { stepUp: true });
}
