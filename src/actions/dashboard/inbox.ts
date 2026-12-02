"use server";

import { inboxCounts } from "@/lib/api/schemas/dashboard";
import { map, object } from "@/lib/api/decode";
import { apiWrite, noContent } from "@/lib/api/write";
import { isToken } from "@/lib/utils/validation";
import type { InboxCounts } from "@/types/dashboard";
import type { ActionResult } from "@/types/shared";

/** The Inbox (A113): the menu's count, and marking a company's pause as seen. */

const countsOnly = map(object({ counts: inboxCounts }), (v) => v.counts);

/** How many things wait for an admin, for the menu badge. Asked every 30 seconds, so only one item is read. */
export async function readInboxCounts(): Promise<ActionResult<InboxCounts>> {
  return apiWrite("/admin/inbox?limit=1", "GET", undefined, countsOnly);
}

/** A company's pause leaves the inbox once an admin has looked at it. */
export async function markPauseSeen(productId: string): Promise<ActionResult<null>> {
  if (!isToken(productId)) return { ok: false, error: { code: "not_found", message: "This product no longer exists.", status: 404 } };
  return apiWrite(`/admin/inbox/company_pause/${encodeURIComponent(productId)}/seen`, "POST", {}, noContent);
}
