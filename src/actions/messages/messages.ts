"use server";

import { invalid } from "@/lib/api/errors";
import { recipientCount, sentMessage } from "@/lib/api/schemas/messages";
import { apiWrite } from "@/lib/api/write";
import { emptyMessage, messageErrors, toNewMessage, type MessageInput } from "@/lib/messages/form";
import { asText } from "@/lib/utils/validation";
import type { AudienceType, RecipientCount, SentMessage } from "@/types/messages";
import type { ActionResult } from "@/types/shared";

/**
 * Messages to investors (flow F16, A111). The count comes first (`dryRun`);
 * the real send can't be undone, so it needs a fresh code, and one key per
 * attempt so a retry never sends it twice.
 */

function prepare(input: MessageInput, productSlug: unknown) {
  const safe = asText(input, emptyMessage()) as MessageInput;
  safe.audience = safe.audience as AudienceType;
  safe.link = safe.link as MessageInput["link"];
  const fields = messageErrors(safe);
  const slug = typeof productSlug === "string" && productSlug ? productSlug : null;
  if (safe.link === "product" && !slug && !fields.link) fields.link = "This product has no page for investors yet. Choose another place to open.";
  return { body: toNewMessage(safe, slug), fields };
}

/** How many investors it would reach. Sends nothing. */
export async function countRecipients(input: MessageInput, productSlug: string | null): Promise<ActionResult<RecipientCount>> {
  const { body, fields } = prepare(input, productSlug);
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite("/admin/messages", "POST", { ...body, dryRun: true }, recipientCount);
}

/** Sends it. Investors get a `platform_message` notification. */
export async function sendMessage(input: MessageInput, productSlug: string | null, idempotencyKey: string): Promise<ActionResult<SentMessage>> {
  const { body, fields } = prepare(input, productSlug);
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite("/admin/messages", "POST", body, sentMessage, { stepUp: true, idempotencyKey });
}
