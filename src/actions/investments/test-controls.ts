"use server";

import { invalid } from "@/lib/api/errors";
import { apiWrite, noContent } from "@/lib/api/write";
import { fakeDepositErrors, generateSalesErrors, payOutNowErrors, toEndUnitValue, toFakeDeposit, toGeneratedSales, type FakeDepositInput, type GenerateSalesInput, type PayOutNowInput } from "@/lib/investments/form";
import { isToken } from "@/lib/utils/validation";
import type { ActionResult } from "@/types/shared";

/**
 * Test controls (flow F18; A103 to A107). The buttons only show in a test
 * environment, and the API answers 404 to all of them in production
 * (rule S11), so hiding them is never the only guard. The answers aren't
 * read: the screen refreshes to show what changed.
 */

const badId = (): ActionResult<never> => ({ ok: false, error: { code: "not_found", message: "This no longer exists.", status: 404 } });
const seg = encodeURIComponent;

/** A103: the investment matures now; the normal payout rule runs. */
export async function matureNow(investmentId: string): Promise<ActionResult<null>> {
  if (!isToken(investmentId)) return badId();
  return apiWrite(`/admin/test/investments/${seg(investmentId)}/mature`, "POST", {}, noContent);
}

/** A104: pays out at once, at the given end unit value or the current one. */
export async function payOutNow(investmentId: string, input: PayOutNowInput): Promise<ActionResult<null>> {
  if (!isToken(investmentId)) return badId();
  const safe = { endUnitValue: String(input?.endUnitValue ?? "") };
  const fields = payOutNowErrors(safe);
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  const endUnitValue = toEndUnitValue(safe);
  return apiWrite(`/admin/test/investments/${seg(investmentId)}/pay-out-now`, "POST", endUnitValue === null ? {} : { endUnitValue }, noContent);
}

/** A105: a deposit that goes pending, then completed within 30 seconds. */
export async function fakeDeposit(investorId: string, input: FakeDepositInput): Promise<ActionResult<null>> {
  if (!isToken(investorId)) return badId();
  const safe = { asset: String(input?.asset ?? ""), network: String(input?.network ?? ""), amount: String(input?.amount ?? "") };
  const fields = fakeDepositErrors(safe);
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite(`/admin/test/investors/${seg(investorId)}/fake-deposit`, "POST", toFakeDeposit(safe), noContent);
}

/** A106: fills the missing periods of the last `days` days with plausible rows. */
export async function generateSales(productId: string, input: GenerateSalesInput): Promise<ActionResult<null>> {
  if (!isToken(productId)) return badId();
  const safe = { days: String(input?.days ?? ""), averageRevenue: String(input?.averageRevenue ?? "") };
  const fields = generateSalesErrors(safe);
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite(`/admin/test/products/${seg(productId)}/generate-sales`, "POST", toGeneratedSales(safe), noContent);
}

/** A107: approves the identity check without photos. */
export async function approveKycNow(investorId: string): Promise<ActionResult<null>> {
  if (!isToken(investorId)) return badId();
  return apiWrite(`/admin/test/kyc/${seg(investorId)}/approve`, "POST", {}, noContent);
}
