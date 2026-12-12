/** The company's in-app notifications (bell in the header). No email. */
export type CompanyNotificationType =
  | "product_approved"
  | "changes_requested"
  | "product_live"
  | "daily_investments"
  | "funding_closed"
  | "company_paid"
  | "company_received"
  | "payout_soon"
  | "debt_created";

export type CompanyNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  productId: string | null;
  createdAt: string;
  readAt: string | null;
};

export type CompanyNotifications = { data: CompanyNotification[]; unreadCount: number };
