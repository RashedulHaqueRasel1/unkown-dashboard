import { ASSETS, NETWORKS } from "@/lib/money/labels";
import { formatCents, parseDollarsToCents } from "@/lib/utils/format";
import type { FakeDeposit, GeneratedSales, InvestmentAdmin, PayoutPreview } from "@/types/investments";

/**
 * Forms on an investment's page and the test controls (flows F14, F18).
 * Pure checks, safe in the browser; the actions check again.
 */

/** A100's form. "Use the latest data" is the usual choice for a stuck payout: missing periods count as no sales. */
export type PayoutInput = { useLatestData: boolean; reason: string };
export const emptyPayout = (): PayoutInput => ({ useLatestData: true, reason: "" });

/**
 * What stops a previewed payout from being confirmed (plan F14): a Low risk
 * investment is never paid less than the amount in, and the figures must add
 * up (`payout = amount + profit − fee`). Null when it may go ahead.
 */
export function previewProblem(investment: Pick<InvestmentAdmin, "plan" | "amountCents">, preview: PayoutPreview): string | null {
  if (investment.plan === "low_risk" && preview.payoutCents < investment.amountCents) {
    return `This would pay ${formatCents(preview.payoutCents)}, less than the ${formatCents(investment.amountCents)} put in. Low risk never pays less, so it can't be confirmed. Tell the backend team.`;
  }
  if (preview.payoutCents !== investment.amountCents + preview.profitCents - preview.transactionFeeCents) {
    return "The preview's figures don't add up (amount + profit − fee). It can't be confirmed. Tell the backend team.";
  }
  return null;
}

/** A102's form. */
export type AutoRenewInput = { autoRenew: boolean; reason: string };

/** A104: an end unit value to pay out at, or empty for the current one. */
export type PayOutNowInput = { endUnitValue: string };

export function payOutNowErrors(input: PayOutNowInput): Record<string, string> {
  const text = input.endUnitValue.trim();
  if (!text) return {};
  const value = Number(text);
  return Number.isFinite(value) && value > 0 ? {} : { endUnitValue: "Write a unit value above 0, or leave it empty for the current one." };
}

export const toEndUnitValue = (input: PayOutNowInput): number | null => (input.endUnitValue.trim() ? Number(input.endUnitValue.trim()) : null);

/** A105's form. */
export type FakeDepositInput = { asset: string; network: string; amount: string };
export const emptyFakeDeposit = (): FakeDepositInput => ({ asset: "USDT", network: "TRC20", amount: "" });

export function fakeDepositErrors(input: FakeDepositInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!(ASSETS as readonly string[]).includes(input.asset)) errors.asset = "Choose a coin.";
  if (!(NETWORKS as readonly string[]).includes(input.network)) errors.network = "Choose a network.";
  const cents = parseDollarsToCents(input.amount);
  if (cents === null || cents <= 0) errors.amount = "Write an amount in dollars, like 1,000.";
  return errors;
}

export const toFakeDeposit = (input: FakeDepositInput): FakeDeposit => ({ asset: input.asset, network: input.network, amountCents: parseDollarsToCents(input.amount) ?? 0 });

/** A106's form. */
export type GenerateSalesInput = { days: string; averageRevenue: string };
export const emptyGenerateSales = (): GenerateSalesInput => ({ days: "90", averageRevenue: "" });
export const GENERATE_DAYS_MAX = 90;

export function generateSalesErrors(input: GenerateSalesInput): Record<string, string> {
  const errors: Record<string, string> = {};
  const days = Number(input.days.trim());
  if (!Number.isInteger(days) || days < 1 || days > GENERATE_DAYS_MAX) errors.days = `Write a number of days from 1 to ${GENERATE_DAYS_MAX}.`;
  const cents = parseDollarsToCents(input.averageRevenue);
  if (cents === null || cents <= 0) errors.averageRevenue = "Write the average revenue per period in dollars.";
  return errors;
}

export const toGeneratedSales = (input: GenerateSalesInput): GeneratedSales => ({ days: Number(input.days.trim()), averageRevenueCents: parseDollarsToCents(input.averageRevenue) ?? 0 });

/** Whether an admin may still cancel it (A101): any running investment, even after the investor's 15 minutes. */
export const canCancel = (investment: Pick<InvestmentAdmin, "status">) => investment.status === "active";

/** Whether a payout can be run by hand (A100). */
export const canRunPayout = (investment: Pick<InvestmentAdmin, "status">) => investment.status === "calculating";
