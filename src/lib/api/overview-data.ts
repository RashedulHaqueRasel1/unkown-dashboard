import { cache } from "react";
import type { ApiResult } from "@/actions/universal-api";
import { signedInRead } from "@/lib/api/read";
import { overview } from "@/lib/api/schemas/overview";
import type { Overview, OverviewRange } from "@/types/overview";

/** The Overview's first answer, rendered on the server so the screen opens with figures. Server-only. */
export const getOverview = cache((range: OverviewRange): Promise<ApiResult<Overview>> => signedInRead(`/admin/overview?range=${range}`, overview));
