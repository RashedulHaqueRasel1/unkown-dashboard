import { universalApi, type HttpMethod } from "@/actions/universal-api";
import { checked } from "@/lib/api/contract";
import { isApiConfigured } from "@/lib/api/config";
import { readStepUpToken, readWalletToken } from "@/lib/api/cookies";
import type { Decoder } from "@/lib/api/decode";
import { errors } from "@/lib/api/errors";
import type { ActionResult, ApiError } from "@/types/shared";

/**
 * Plain-English messages for the staff API's error codes
 * (docs/admin/backend-docs). Anything not listed keeps the API's own message.
 */
const messages: Record<string, string> = {
  forbidden: "You don't have permission to do this.",
  not_found: "This no longer exists. It may have been removed.",
  company_suspended: "This company is suspended. You can view, not change.",
  already_decided: "Someone has already decided this. Refresh to see what happened.",
  email_in_use: "This email already belongs to a Unisonex staff account, maybe on another company's team.",
  last_owner: "A company needs at least one owner. Make someone else owner first.",
  cannot_remove_self: "You can't remove yourself. Ask another owner.",
  act_as_company_required: "Choose a company to act as first.",
  in_review: "This product is waiting for review, so it can't change now. Take it back to draft first.",
  needs_request: "These terms can't change directly on a live product. Ask an admin to change them.",
  request_pending: "There's already a request like this waiting. Cancel that one first.",
  invalid_campaign_status: "The campaign can't do that in its current state. Refresh to see where it is.",
  campaign_ended: "This campaign's closing date has passed. Move the closing date first.",
  step_up_required: "Enter the code from your authenticator app to do this.",
  wallet_locked: "The Wallet page locked itself after 10 minutes. Enter your authenticator code to open it again.",
  being_signed: "Another admin is sending this withdrawal right now. Wait 10 minutes before trying.",
  not_awaiting_signature: "This withdrawal isn't waiting to be sent any more. Refresh to see what happened.",
  tx_already_used: "This transaction ID is already recorded for another withdrawal.",
  unknown_wallet: "TronLink sent from an address that isn't an active hot wallet on this page.",
  duplicate_address: "This address is already on the list.",
  period_locked: "A payout already used this period, so it can't change directly. Ask for a correction instead.",
  period_in_future: "This period hasn't ended yet. Add its data once it has.",
  period_not_aligned: "Choose the start of a period: a whole hour, or a day.",
  import_expired: "This upload is over an hour old. Upload the file again.",
  already_answered: "Someone has already answered this. Refresh to see the answer.",
  in_use: "Another investor already uses this. Check it, or change theirs first.",
  not_empty: "The account still has money or running investments. It can close once both are at zero.",
  kyc_not_pending: "This identity check isn't waiting any more. Refresh to see its decision.",
  balance_below_zero: "That would take Available below zero.",
  current_device: "This is the device the investor is using now.",
  not_found_at_provider: "The payment provider has no transaction with this hash on that coin and network. Check the hash, coin and network.",
  already_credited: "This transaction is already credited to an investor.",
  insufficient_available: "The investor's Available is less than this deposit, so it can't be taken back. Put the account on hold and decide separately.",
  not_awaiting_review: "This withdrawal isn't waiting for review any more. Refresh to see what happened.",
  investor_frozen: "The investor's account is on hold, so this withdrawal can't be sent.",
  alert_flag: "This withdrawal has a red warning, so approve it on its own.",
  not_calculating: "This investment isn't waiting for its payout any more. Refresh to see what happened.",
  not_active: "This investment isn't running any more, so it can't be cancelled or changed. Refresh to see what happened.",
  insufficient_balance: "There isn't that much in the account. Check the balance and try a smaller amount.",
};

export function explain(error: ApiError): ApiError {
  const message = messages[error.code];
  return message ? { ...error, message } : error;
}

/** A write to the API, checked against its decoder, as an action result. */
export async function apiWrite<T>(
  endpoint: string,
  method: HttpMethod,
  data: unknown,
  decode: Decoder<T>,
  options: { actAsCompany?: string; stepUp?: boolean; idempotencyKey?: string; wallet?: boolean } = {},
): Promise<ActionResult<T>> {
  if (!isApiConfigured()) return { ok: false, error: errors.notConfigured() };
  const { stepUp, wallet, ...rest } = options;
  // Rule S5: the token from A6 lives in an HttpOnly cookie; without one the API answers step_up_required and the screen asks for a code.
  const stepUpToken = stepUp ? await readStepUpToken() : undefined;
  // The Wallet page's own 10-minute unlock; without it the API answers wallet_locked.
  const walletToken = wallet ? await readWalletToken() : undefined;
  const res = checked(
    await universalApi({ endpoint, method, data, ...rest, ...(stepUpToken ? { stepUpToken } : {}), ...(walletToken ? { walletToken } : {}) }),
    decode,
    `${method} ${endpoint}`,
  );
  return res.ok ? { ok: true, data: res.data } : { ok: false, error: explain(res.error) };
}

/** Accepts any answer, for `204 No Content`. */
export const noContent: Decoder<null> = () => ({ ok: true, value: null });

/** A reason for a change investors can feel (rule S6): 1 to 500 characters. */
export function reasonError(reason: unknown, required = true): string | null {
  const text = typeof reason === "string" ? reason.trim() : "";
  if (!text) return required ? "Write a reason. It goes in the audit log." : null;
  if (text.length > 500) return "Keep the reason under 500 characters.";
  return null;
}
