import { isFilled } from "@/lib/utils/validation";
import type { MemberVisibility, TeamAdmin, TeamChanges } from "@/types/investor-teams";

/** Checks for the Investor teams forms. The API checks again. */

export type TeamEditInput = { name: string; slug: string; description: string; memberVisibility: MemberVisibility; reason: string };
type Current = Pick<TeamAdmin, "name" | "slug" | "description" | "memberVisibility">;

export const teamEditInput = (t: Current): TeamEditInput => ({ name: t.name, slug: t.slug, description: t.description, memberVisibility: t.memberVisibility, reason: "" });

/** Only what changed, trimmed. */
export function toTeamChanges(input: TeamEditInput, current: Current): TeamChanges {
  const changes: TeamChanges = {};
  const slug = input.slug.trim().toLowerCase();
  if (input.name.trim() !== current.name) changes.name = input.name.trim();
  if (slug !== current.slug) changes.slug = slug;
  if (input.description.trim() !== current.description) changes.description = input.description.trim();
  if (input.memberVisibility !== current.memberVisibility) changes.memberVisibility = input.memberVisibility;
  return changes;
}

export function teamEditErrors(changes: TeamChanges): Record<string, string> {
  const fields: Record<string, string> = {};
  if (changes.name !== undefined && (changes.name.length < 3 || changes.name.length > 40)) fields.name = "Use 3 to 40 characters.";
  if (changes.slug !== undefined && !/^[a-z0-9][a-z0-9_-]{1,28}[a-z0-9]$/.test(changes.slug)) fields.slug = "Use 3 to 30 small letters, numbers, - or _.";
  if (changes.description !== undefined && changes.description.length > 300) fields.description = "Use 300 characters or fewer.";
  return fields;
}

export const usernameError = (username: unknown) => (isFilled(username) && username.trim().replace(/^@/, "").length >= 3 ? null : "Enter the investor's username.");
