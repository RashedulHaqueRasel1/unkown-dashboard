import { cache } from "react";
import type { ApiResult } from "@/actions/universal-api";
import { signedInRead } from "@/lib/api/read";
import { page } from "@/lib/api/schemas/companies";
import { teamAdmin, teamEvent, teamRow, teamSummary } from "@/lib/api/schemas/investor-teams";
import { apiSearch } from "@/lib/tables/query";
import type { ListQuery, Page } from "@/types/shared";
import type { TeamAdmin, TeamEvent, TeamRow, TeamSummary } from "@/types/investor-teams";

/** Reads for the Investor teams screens. Server-only, cached per request. */

const team = (id: string) => `/admin/teams/${encodeURIComponent(id)}`;

export const getTeams = cache((query: ListQuery): Promise<ApiResult<Page<TeamRow>>> => signedInRead(`/admin/teams?${apiSearch(query)}`, page(teamRow)));

/** The four figures over the list. */
export const getTeamSummary = cache((): Promise<ApiResult<TeamSummary>> => signedInRead("/admin/teams/summary", teamSummary));

export const getTeam = cache((id: string): Promise<ApiResult<TeamAdmin>> => signedInRead(team(id), teamAdmin));

/** What happened in the team, newest first. */
export const getTeamEvents = cache((id: string, cursor: string | null): Promise<ApiResult<Page<TeamEvent>>> => {
  const search = new URLSearchParams({ limit: "15" });
  if (cursor) search.set("cursor", cursor);
  return signedInRead(`${team(id)}/events?${search}`, page(teamEvent));
});
