"use server";

import { invalid } from "@/lib/api/errors";
import { depositAdmin, depositLookup } from "@/lib/api/schemas/money";
import { apiWrite, reasonError } from "@/lib/api/write";
import { cleanRefCode, matchErrors, toMatch, type MatchInput } from "@/lib/money/form";
import { isToken } from "@/lib/utils/validation";
import type { DepositAdmin, DepositLookup } from "@/types/money";
import type { ActionResult } from "@/types/shared";

/** Fixing deposits by hand (flow F12; A85, A86). Both move money: a code and one key per attempt. */

const badId = (): ActionResult<never> => ({ ok: false, error: { code: "not_found", message: "This deposit no longer exists.", status: 404 } });

/**
 * A85. Credits coins the provider received but couldn't tie to an investor.
 * The API checks the provider has it, on the right coin and network, at least
 * $20 and not already credited; the investor is told as for any deposit.
 */
export async function matchDeposit(input: MatchInput, idempotencyKey: string): Promise<ActionResult<DepositAdmin>> {
  const fields = matchErrors(input);
  const why = reasonError(input?.reason);
  if (why) fields.reason = why;
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite("/admin/deposits/match", "POST", toMatch(input), depositAdmin, { stepUp: true, idempotencyKey });
}

/** A86. Only a credited deposit; takes it back out of Available, never below zero. */
export async function reverseDeposit(id: string, reason: string, idempotencyKey: string): Promise<ActionResult<DepositAdmin>> {
  if (!isToken(id)) return badId();
  const why = reasonError(reason);
  if (why) return { ok: false, error: invalid({ reason: why }) };
  return apiWrite(`/admin/deposits/${encodeURIComponent(id)}/reverse`, "POST", { reason: reason.trim() }, depositAdmin, { stepUp: true, idempotencyKey });
}

/** One deposit by the reference code the investor sees ("482U 1j3A 62"): who, how much, and the last TXID they submitted. */
export async function findDepositByRef(text: string): Promise<ActionResult<DepositLookup>> {
  const ref = cleanRefCode(typeof text === "string" ? text : "");
  if (!ref) return { ok: false, error: invalid({ ref: "A reference code has 8 to 12 letters and numbers, like 482U 1j3A 62." }) };
  return apiWrite(`/admin/deposits/lookup?ref=${encodeURIComponent(ref)}`, "GET", undefined, depositLookup);
}
