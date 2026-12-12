import { array, integer, isoDateTime, nullable, object, string, withDefault, type Decoder } from "@/lib/api/decode";
import type { CompanyNotification, CompanyNotifications } from "@/types/notifications";

/** GET /company/notifications: the latest notifications and how many are unread. */
export const companyNotification: Decoder<CompanyNotification> = object({
  id: string,
  type: string,
  title: string,
  body: withDefault(string, ""),
  productId: withDefault(nullable(string), null),
  createdAt: isoDateTime,
  readAt: withDefault(nullable(isoDateTime), null),
});

export const companyNotifications: Decoder<CompanyNotifications> = object({
  data: array(companyNotification, { skipInvalid: true }),
  unreadCount: integer,
});

export const unreadOnly: Decoder<{ unreadCount: number }> = object({ unreadCount: integer });
