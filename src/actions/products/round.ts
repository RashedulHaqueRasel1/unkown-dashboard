"use server";

import { invalid } from "@/lib/api/errors";
import { productAdmin } from "@/lib/api/schemas/products";
import { apiWrite, reasonError } from "@/lib/api/write";
import { roundMoneyErrors, toRoundMoney, type RoundMoneyInput, type RoundMoneyKind } from "@/lib/products/round";
import { isToken } from "@/lib/utils/validation";
import type { ProductAdmin } from "@/types/products";
import type { ActionResult } from "@/types/shared";

/**
 * A funding round's money, recorded by an admin (09, "Round money"):
 * A125 sends the round's money to the company, A126 records what it paid
 * back. Each takes a fresh code and one Idempotency-Key per attempt.
 */
export async function recordRoundMoney(productId: string, kind: RoundMoneyKind, input: RoundMoneyInput, idempotencyKey: string, now: number): Promise<ActionResult<ProductAdmin>> {
  if (!isToken(productId)) return { ok: false, error: { code: "not_found", message: "This product no longer exists.", status: 404 } };
  if (kind !== "release" && kind !== "repayment") return { ok: false, error: invalid({ kind: "Choose what to record." }) };
  const safe: RoundMoneyInput = {
    amount: String(input?.amount ?? ""),
    reference: String(input?.reference ?? ""),
    receivedOn: String(input?.receivedOn ?? ""),
    reason: String(input?.reason ?? ""),
  };
  const fields = roundMoneyErrors(kind, safe, now);
  // Sending money needs a reason; a repayment may have none.
  const why = reasonError(safe.reason, kind === "release");
  if (why) fields.reason = why;
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite(`/admin/products/${encodeURIComponent(productId)}/round/${kind}`, "POST", toRoundMoney(kind, safe), productAdmin, { stepUp: true, idempotencyKey });
}
