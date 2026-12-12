"use server";

import { companyNotifications, unreadOnly } from "@/lib/api/schemas/notifications";
import { apiWrite } from "@/lib/api/write";
import { isToken } from "@/lib/utils/validation";
import type { CompanyNotifications } from "@/types/notifications";
import type { ActionResult } from "@/types/shared";

/** The company's bell: its latest notifications, newest first, and the unread count. */
export async function readCompanyNotifications(): Promise<ActionResult<CompanyNotifications>> {
  return apiWrite("/company/notifications?limit=30", "GET", undefined, companyNotifications);
}

/** Marks every notification as read once the list has been opened. */
export async function markAllCompanyNotificationsRead(): Promise<ActionResult<{ unreadCount: number }>> {
  return apiWrite("/company/notifications/read-all", "POST", {}, unreadOnly);
}

/** Marks one notification as read. */
export async function markCompanyNotificationRead(id: string): Promise<ActionResult<{ unreadCount: number }>> {
  if (!isToken(id)) return { ok: false, error: { code: "not_found", message: "That notification no longer exists.", status: 404 } };
  return apiWrite(`/company/notifications/${encodeURIComponent(id)}/read`, "POST", {}, unreadOnly);
}
