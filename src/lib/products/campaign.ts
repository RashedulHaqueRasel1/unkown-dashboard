import { can } from "@/lib/permissions";
import type { StaffUser } from "@/types/auth";
import type { CampaignStatus, ProductAdmin, RequestType } from "@/types/products";

/**
 * Which campaign actions a person gets on a product (flow F6, 03 "Who needs
 * approval"). Pausing is never a request. Resuming, closing and changing
 * terms are requests for a company owner and direct for an admin (acting as
 * the company or not: an admin's /company/* call always applies at once, S8).
 */

export type CampaignActions = {
  /** Whether this person's resume, close and change go straight through. */
  direct: boolean;
  pause: boolean;
  resume: boolean;
  close: boolean;
  changeTerms: boolean;
  removeRisk: boolean;
  /** An open request of this type already waits, so asking again would answer 409 request_pending. */
  pending: Partial<Record<RequestType, string>>;
  /** Why nothing can change, when nothing can: shown instead of the buttons. */
  blockedReason: string | null;
};

const PAUSABLE: CampaignStatus[] = ["live", "fully_funded"];
const CLOSABLE: CampaignStatus[] = ["live", "paused", "fully_funded"];
const ENDED: CampaignStatus[] = ["closed", "completed"];

export function campaignActions(
  p: Pick<ProductAdmin, "reviewStatus" | "campaign" | "openRequests">,
  user: Pick<StaffUser, "kind" | "permissions">,
  options: { companySuspended?: boolean; now?: number } = {},
): CampaignActions {
  const direct = user.kind === "admin" && can(user, "campaign.manage");
  const mayPause = direct || can(user, "campaign.pause");
  const mayRequest = direct || can(user, "campaign.request");
  const pending: CampaignActions["pending"] = {};
  for (const r of p.openRequests) if (r.status === "pending") pending[r.type] = r.id;

  const none = { direct, pause: false, resume: false, close: false, changeTerms: false, removeRisk: false, pending };
  if (!p.campaign || p.reviewStatus !== "approved") return { ...none, blockedReason: null };
  if (options.companySuspended && !direct) return { ...none, blockedReason: "This company is suspended. You can view, not change." };

  const status = p.campaign.status;
  const ended = ENDED.includes(status);
  const pastEnd = Date.parse(p.campaign.endsAt) <= (options.now ?? Date.now());
  return {
    direct,
    pause: mayPause && PAUSABLE.includes(status),
    // After endsAt a resume answers 409 campaign_ended: the end date has to move first.
    resume: mayRequest && status === "paused" && !pastEnd,
    close: mayRequest && CLOSABLE.includes(status),
    changeTerms: mayRequest && !ended,
    removeRisk: mayRequest && !ended,
    pending,
    blockedReason: ended ? "This campaign has ended. A new round is a new product." : null,
  };
}

/** Button words differ by who presses them (plan, "Product page"). */
export const resumeLabel = (direct: boolean) => (direct ? "Resume campaign" : "Ask to resume");
export const closeLabel = (direct: boolean) => (direct ? "Close campaign" : "Ask to close");
export const changeTermsLabel = (direct: boolean) => (direct ? "Change terms" : "Ask to change terms");

/** "64%": how much of the target is raised, never over 100. */
export const raisedPercent = (c: { poolCents: number; targetCapCents: number }) =>
  c.targetCapCents > 0 ? Math.min(100, Math.round((c.poolCents / c.targetCapCents) * 100)) : 0;

/** "in 3 days", "in 5h", "2 days ago": how far `iso` is from now, for the closing date. */
export function relativeTo(iso: string, now: number): string {
  const diff = Date.parse(iso) - now;
  const minutes = Math.round(Math.abs(diff) / 60_000);
  if (minutes === 0) return "just now";
  const span = minutes < 60 ? `${minutes} min` : minutes < 60 * 24 ? `${Math.round(minutes / 60)}h` : `${Math.round(minutes / 1440)} ${Math.round(minutes / 1440) === 1 ? "day" : "days"}`;
  return diff >= 0 ? `in ${span}` : `${span} ago`;
}

/** Whether a request waits over a day: shown red to admins (A46). */
export const isOverdue = (requestedAt: string, now: number) => now - Date.parse(requestedAt) > 24 * 60 * 60 * 1000;

/** A request type that needs a fresh authenticator code to approve (A47; a correction moves money, 04 A55). */
export const approvalNeedsStepUp = (type: RequestType) => type === "change_terms" || type === "close" || type === "correction";
