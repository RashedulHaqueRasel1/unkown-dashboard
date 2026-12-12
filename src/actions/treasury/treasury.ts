"use server";

import { invalid } from "@/lib/api/errors";
import { ledgerEntry } from "@/lib/api/schemas/treasury";
import { apiWrite, reasonError } from "@/lib/api/write";
import {
  emptyReceived,
  emptySent,
  receivedErrors,
  reserveErrors,
  sentErrors,
  toCompanyReceived,
  toCompanySent,
  toReserveMove,
  type ReceivedInput,
  type ReserveInput,
  type SentInput,
} from "@/lib/treasury/form";
import { RESERVE_MOVES } from "@/lib/treasury/labels";
import { asText, isToken } from "@/lib/utils/validation";
import type { ActionResult } from "@/types/shared";
import type { LedgerEntry, ReserveMoveKind } from "@/types/treasury";

/**
 * Recording money the platform moves by hand (flow F19; A117 to A123). Each
 * takes a fresh code; the recordings take one key per attempt, so a retry
 * never records money twice. Nothing is ever deleted: a
 * mistake is undone with an opposite entry.
 */

const badId = (what: string): ActionResult<never> => ({ ok: false, error: { code: "not_found", message: `This ${what} no longer exists.`, status: 404 } });

function check(fields: Record<string, string>, reason: unknown, required = true): ActionResult<never> | null {
  const why = reasonError(reason, required);
  if (why) fields.reason = why;
  return Object.keys(fields).length ? { ok: false, error: invalid(fields) } : null;
}

/** A117 (top up), A118 (take out) and A119 (move revenue). `byTx`: crypto is on, so a top-up is a TXID the API checks on the chain. */
export async function moveReserve(kind: ReserveMoveKind, input: ReserveInput, idempotencyKey: string, byTx = false): Promise<ActionResult<LedgerEntry>> {
  const move = RESERVE_MOVES[kind];
  if (!move) return badId("kind of move");
  const safe: ReserveInput = {
    ...asText(input, { amount: "", reference: "", reason: "", txHash: "" }),
    to: input?.to === "outside" ? "outside" : "reserve_fund",
    network: input?.network === "BEP20" ? "BEP20" : "TRC20",
  };
  const tx = byTx === true && kind === "top_up";
  const failed = check(reserveErrors(safe, tx), safe.reason);
  if (failed) return failed;
  return apiWrite(move.path, "POST", toReserveMove(kind, safe, tx), ledgerEntry, { stepUp: true, idempotencyKey });
}

/** A121. The transfer itself was made from the reserve fund's wallet; this records it. */
export async function recordCompanySent(companyId: string, input: SentInput, idempotencyKey: string): Promise<ActionResult<LedgerEntry>> {
  if (!isToken(companyId)) return badId("company");
  const safe = asText(input, emptySent(0));
  const failed = check(sentErrors(safe, Date.now()), safe.reason);
  if (failed) return failed;
  return apiWrite(`/admin/companies/${encodeURIComponent(companyId)}/funding/sent`, "POST", toCompanySent(safe), ledgerEntry, { stepUp: true, idempotencyKey });
}

/** A122. Entered by an admin when the company pays its profit share. */
export async function recordCompanyReceived(companyId: string, input: ReceivedInput, idempotencyKey: string): Promise<ActionResult<LedgerEntry>> {
  if (!isToken(companyId)) return badId("company");
  const safe = asText(input, emptyReceived(0));
  const failed = check(receivedErrors(safe, Date.now()), safe.reason, false);
  if (failed) return failed;
  return apiWrite(`/admin/companies/${encodeURIComponent(companyId)}/funding/received`, "POST", toCompanyReceived(safe), ledgerEntry, { stepUp: true, idempotencyKey });
}

/** A123. Only entries made by hand; an opposite entry, nothing deleted. */
export async function reverseEntry(id: string, reason: string): Promise<ActionResult<LedgerEntry>> {
  if (!isToken(id)) return badId("entry");
  const failed = check({}, reason);
  if (failed) return failed;
  return apiWrite(`/admin/treasury/entries/${encodeURIComponent(id)}/reverse`, "POST", { reason: String(reason).trim() }, ledgerEntry, { stepUp: true });
}
