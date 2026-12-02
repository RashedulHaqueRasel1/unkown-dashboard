"use server";

import { invalid } from "@/lib/api/errors";
import { actAsLink, adjustment, investorAdmin, note } from "@/lib/api/schemas/investors";
import { apiWrite, noContent, reasonError } from "@/lib/api/write";
import { adjustErrors, editErrors, noteError, type AdjustInput } from "@/lib/investors/form";
import { parseMoney } from "@/lib/sales/form";
import { isToken } from "@/lib/utils/validation";
import type { ActAsLink, Adjustment, InvestorAdmin, InvestorChanges, Note } from "@/types/investors";
import type { ActionResult } from "@/types/shared";

/** Running an investor's account as an admin (flows F15, F15a; A69 to A74, A80, A82, A93). */

const path = (id: string) => `/admin/investors/${encodeURIComponent(id)}`;
const badId = (): ActionResult<never> => ({ ok: false, error: { code: "not_found", message: "This investor no longer exists.", status: 404 } });
const reasonOnly = (reason: string): ActionResult<never> | null => {
  const error = reasonError(reason);
  return error ? { ok: false, error: invalid({ reason: error }) } : null;
};

/** A69. Only the fields that changed. A new phone ends the investor's sessions. */
export async function editInvestor(id: string, changes: InvestorChanges, reason: string): Promise<ActionResult<InvestorAdmin>> {
  if (!isToken(id)) return badId();
  if (!Object.keys(changes ?? {}).length) return { ok: false, error: { code: "validation_failed", message: "Nothing has changed yet." } };
  const fields = editErrors(changes);
  const why = reasonError(reason);
  if (why) fields.reason = why;
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite(path(id), "PATCH", { ...changes, reason: reason.trim() }, investorAdmin);
}

/** A70. While frozen the investor can read, but not invest, deposit or withdraw. */
export async function setInvestorFrozen(id: string, frozen: boolean, reason: string): Promise<ActionResult<InvestorAdmin>> {
  if (!isToken(id)) return badId();
  const bad = reasonOnly(reason);
  if (bad) return bad;
  return apiWrite(`${path(id)}/${frozen ? "freeze" : "unfreeze"}`, "POST", { reason: reason.trim() }, investorAdmin, { stepUp: true });
}

/** A71. Only with a zero balance and nothing running; the data is kept. */
export async function closeInvestor(id: string, reason: string): Promise<ActionResult<InvestorAdmin>> {
  if (!isToken(id)) return badId();
  const bad = reasonOnly(reason);
  if (bad) return bad;
  return apiWrite(`${path(id)}/close`, "POST", { reason: reason.trim() }, investorAdmin, { stepUp: true });
}

/** A72. Turns off two-step sign-in and ends the investor's sessions. */
export async function resetInvestorTwoFactor(id: string, reason: string): Promise<ActionResult<null>> {
  if (!isToken(id)) return badId();
  const bad = reasonOnly(reason);
  if (bad) return bad;
  return apiWrite(`${path(id)}/reset-2fa`, "POST", { reason: reason.trim() }, noContent, { stepUp: true });
}

/** A72. Sends the investor the normal reset code. Admins never see or set a password. */
export async function sendPasswordReset(id: string): Promise<ActionResult<null>> {
  if (!isToken(id)) return badId();
  return apiWrite(`${path(id)}/send-password-reset`, "POST", {}, noContent);
}

/** A73. Ends one of the investor's sessions. One already gone counts as done. */
export async function signOutDevice(id: string, deviceId: string): Promise<ActionResult<null>> {
  if (!isToken(id) || !isToken(deviceId)) return badId();
  const res = await apiWrite(`${path(id)}/devices/${encodeURIComponent(deviceId)}`, "DELETE", undefined, noContent);
  return !res.ok && res.error.code === "not_found" ? { ok: true, data: null } : res;
}

/** A74. A note for admins only. */
export async function addNote(id: string, body: string): Promise<ActionResult<Note>> {
  if (!isToken(id)) return badId();
  const error = noteError(body ?? "");
  if (error) return { ok: false, error: invalid({ body: error }) };
  return apiWrite(`${path(id)}/notes`, "POST", { body: body.trim() }, note);
}

/**
 * A93. Changes Available only, as an `adjustment` transaction. The amount is
 * typed twice; the reason stays with admins. One key per attempt, so a retry
 * never adjusts twice.
 */
export async function adjustBalance(id: string, input: AdjustInput, availableCents: number, idempotencyKey: string): Promise<ActionResult<Adjustment>> {
  if (!isToken(id)) return badId();
  const fields = adjustErrors(input, availableCents);
  const why = reasonError(input?.reason);
  if (why) fields.reason = why;
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  const amountCents = parseMoney(input.amount, true) as number;
  return apiWrite(
    `${path(id)}/adjustments`,
    "POST",
    { amountCents, confirmAmountCents: parseMoney(input.confirmAmount, true), reason: input.reason.trim() },
    adjustment,
    { stepUp: true, idempotencyKey },
  );
}

/** A80. A one-time link to the investor app, as this investor, good for 60 seconds. */
export async function startActingAsInvestor(id: string, reason: string): Promise<ActionResult<ActAsLink>> {
  if (!isToken(id)) return badId();
  const bad = reasonOnly(reason);
  if (bad) return bad;
  return apiWrite(`${path(id)}/act-as`, "POST", { reason: reason.trim() }, actAsLink, { stepUp: true });
}

/** A82. Ends an act-as session at once. One already ended counts as done. */
export async function endActAsSession(sessionId: string): Promise<ActionResult<null>> {
  if (!isToken(sessionId)) return badId();
  const res = await apiWrite(`/admin/act-as/${encodeURIComponent(sessionId)}`, "DELETE", undefined, noContent);
  return !res.ok && res.error.code === "not_found" ? { ok: true, data: null } : res;
}
