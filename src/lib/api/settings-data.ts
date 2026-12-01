import { cache } from "react";
import type { ApiResult } from "@/actions/universal-api";
import { signedInRead } from "@/lib/api/read";
import { emergency } from "@/lib/api/schemas/settings";
import type { Emergency } from "@/types/settings";

/** Reads for the Settings screen (docs/admin/backend-docs/08-settings-dashboard.md). Server-only. */

/** A110. The emergency switches. */
export const getEmergency = cache((): Promise<ApiResult<Emergency>> => signedInRead("/admin/emergency", emergency));
