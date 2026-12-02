import { cache } from "react";
import type { ApiResult } from "@/actions/universal-api";
import { signedInRead } from "@/lib/api/read";
import { page } from "@/lib/api/schemas/companies";
import { sentMessage } from "@/lib/api/schemas/messages";
import type { SentMessage } from "@/types/messages";
import type { Page } from "@/types/shared";

/** Reads for Messages (A111). Server-only. */

/** Messages already sent, newest first. */
export const getMessages = cache((cursor: string | null): Promise<ApiResult<Page<SentMessage>>> => {
  const search = new URLSearchParams({ limit: "25" });
  if (cursor) search.set("cursor", cursor);
  return signedInRead(`/admin/messages?${search}`, page(sentMessage));
});
