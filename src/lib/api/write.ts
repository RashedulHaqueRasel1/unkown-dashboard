import { universalApi, type HttpMethod } from "@/actions/universal-api";
import { checked } from "@/lib/api/contract";
import { isApiConfigured } from "@/lib/api/config";
import { readStepUpToken } from "@/lib/api/cookies";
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
  email_in_use: "This email already belongs to a Vestora staff account, maybe on another company's team.",
  last_owner: "A company needs at least one owner. Make someone else owner first.",
  cannot_remove_self: "You can't remove yourself. Ask another owner.",
  act_as_company_required: "Choose a company to act as first.",
  in_review: "This product is waiting for review, so it can't change now. Take it back to draft first.",
  needs_request: "These terms can't change directly on a live product. Ask an admin to change them.",
  request_pending: "There's already a request like this waiting. Cancel that one first.",
  invalid_campaign_status: "The campaign can't do that in its current state. Refresh to see where it is.",
  campaign_ended: "This campaign's closing date has passed. Move the closing date first.",
  step_up_required: "Enter the code from your authenticator app to do this.",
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
  options: { actAsCompany?: string; stepUp?: boolean } = {},
): Promise<ActionResult<T>> {
  if (!isApiConfigured()) return { ok: false, error: errors.notConfigured() };
  const { stepUp, ...rest } = options;
  // Rule S5: the token from A6 lives in an HttpOnly cookie; without one the API answers step_up_required and the screen asks for a code.
  const stepUpToken = stepUp ? await readStepUpToken() : undefined;
  const res = checked(
    await universalApi({ endpoint, method, data, ...rest, ...(stepUpToken ? { stepUpToken } : {}) }),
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
