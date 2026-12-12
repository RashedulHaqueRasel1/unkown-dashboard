import type { IconName } from "@/components/ui";
import { can, isCompanyOwner, type Permission } from "@/lib/permissions";
import type { StaffUser } from "@/types/auth";
import type { ActingAs } from "@/types/companies";

/**
 * The console menus (plan, section 4). A person only sees items they can
 * use: "if you can't do it, it isn't shown" (plan, section 2).
 */

export type NavItem = {
  label: string;
  href: string;
  icon: IconName;
  /** Shown only with this permission. */
  permission?: Permission;
  /** Shown only to company owners (Funding has no permission of its own). */
  ownerOnly?: boolean;
};

export type NavGroup = { label: string | null; items: NavItem[] };

export const CONSOLE_HOME = "/";

export const adminNav: NavGroup[] = [
  {
    label: null,
    items: [
      { label: "Dashboard", href: "/", icon: "home", permission: "dashboard.read" },
      { label: "Inbox", href: "/inbox", icon: "inbox", permission: "dashboard.read" },
    ],
  },
  {
    label: "Companies",
    items: [
      { label: "Applications", href: "/applications", icon: "document", permission: "application.review" },
      { label: "Companies", href: "/companies", icon: "building", permission: "company.manage" },
    ],
  },
  {
    label: "Products",
    items: [
      { label: "Products", href: "/products", icon: "layers", permission: "product.review" },
      { label: "Campaigns", href: "/campaigns", icon: "chart", permission: "campaign.manage" },
      { label: "Sales data", href: "/sales-data", icon: "coins", permission: "sales.release" },
    ],
  },
  {
    label: "Investors",
    items: [
      { label: "Investors", href: "/investors", icon: "users", permission: "investor.read" },
      { label: "Investor teams", href: "/investor-teams", icon: "users", permission: "investor.read" },
      { label: "Identity checks", href: "/identity-checks", icon: "fingerprint", permission: "kyc.review" },
    ],
  },
  {
    label: "Money",
    items: [
      { label: "Deposits", href: "/deposits", icon: "arrowDown", permission: "deposit.manage" },
      { label: "Withdrawals", href: "/withdrawals", icon: "wallet", permission: "withdrawal.approve" },
      { label: "Investments", href: "/investments", icon: "briefcase", permission: "investment.read" },
      { label: "Payouts", href: "/payouts", icon: "bank", permission: "payout.run" },
      { label: "Treasury", href: "/treasury", icon: "vault", permission: "treasury.read" },
      { label: "Wallet", href: "/wallet", icon: "key", permission: "wallet.manage" },
    ],
  },
  {
    label: "Platform",
    items: [
      { label: "Messages", href: "/messages", icon: "mail", permission: "message.send" },
      { label: "Settings", href: "/settings", icon: "key", permission: "settings.fees" },
      { label: "Admins", href: "/admins", icon: "shield", permission: "admin.manage" },
      { label: "Audit log", href: "/audit-log", icon: "audit", permission: "audit.read" },
    ],
  },
];

export const companyNav: NavGroup[] = [
  {
    label: null,
    items: [
      { label: "Dashboard", href: "/", icon: "home" },
      { label: "Products", href: "/products", icon: "layers" },
      { label: "Sales data", href: "/sales-data", icon: "coins", permission: "sales.write" },
      { label: "Updates", href: "/updates", icon: "document", permission: "content.write" },
      { label: "Questions", href: "/questions", icon: "quote", permission: "content.write" },
      { label: "Requests", href: "/requests", icon: "clock", permission: "campaign.request" },
      { label: "Funding", href: "/funding", icon: "bank", ownerOnly: true },
      { label: "Company profile", href: "/profile", icon: "building", permission: "company.profile.edit" },
      { label: "Team", href: "/team", icon: "users", permission: "company.team.manage" },
      { label: "Activity", href: "/activity", icon: "audit", permission: "company.audit.read" },
    ],
  },
];

// An admin acting as a company counts as its owner for owner-only items.
const visible = (user: StaffUser) => (item: NavItem) =>
  (!item.permission || can(user, item.permission)) && (!item.ownerOnly || isCompanyOwner(user) || user.kind === "admin");

/**
 * This person's menu: the admin or company groups, without the items they
 * can't use, and without empty groups. An admin acting as a company gets the
 * company's menu (flow F10).
 */
export function navFor(user: StaffUser, actingAs: ActingAs | null = null): NavGroup[] {
  const groups = user.kind === "admin" && !actingAs ? adminNav : companyNav;
  return groups.map((g) => ({ ...g, items: g.items.filter(visible(user)) })).filter((g) => g.items.length > 0);
}

/** Whether `href` is the current section: exact for the dashboard, by prefix for everything else. */
export function isNavActive(pathname: string | null, href: string): boolean {
  if (!pathname) return false;
  if (href === CONSOLE_HOME) return pathname === CONSOLE_HOME;
  return pathname === href || pathname.startsWith(`${href}/`);
}

const sectionsOf = (groups: NavGroup[]) => groups.flatMap((g) => g.items.map((i) => i.href)).filter((href) => href !== CONSOLE_HOME);
const companySections = new Set(sectionsOf(companyNav));
const adminSections = new Set(sectionsOf(adminNav));
/** Admin sections a company user never sees, not even an admin acting as a company. */
const ADMIN_ONLY_SECTIONS = [...adminSections].filter((href) => !companySections.has(href));
/** Company sections an admin sees only while acting as that company (flow F10). */
const COMPANY_ONLY_SECTIONS = [...companySections].filter((href) => !adminSections.has(href));

/**
 * Whether `pathname` is under an admin-only section (Applications, Companies,
 * Investors…). The company portal answers these with a real 404 from
 * proxy.ts, before the page streams, so the status and title don't give away
 * that the page exists (plan, section 4).
 */
export function isAdminOnlyPath(pathname: string): boolean {
  return ADMIN_ONLY_SECTIONS.some((href) => isNavActive(pathname, href));
}

/**
 * Whether `pathname` is under a company-only section (Team, Profile,
 * Activity…). On the admin portal, proxy.ts answers these with a real 404
 * unless the admin is acting as a company; the page still checks too.
 */
export function isCompanyOnlyPath(pathname: string): boolean {
  return COMPANY_ONLY_SECTIONS.some((href) => isNavActive(pathname, href));
}

/** The title for the top bar: the menu item the path is under. */
export function titleFor(pathname: string | null, groups: NavGroup[]): string {
  for (const group of groups) for (const item of group.items) if (isNavActive(pathname, item.href)) return item.label;
  return "Dashboard";
}

/** Who this is, under their name: "Admin", "Owner · Dhaka Tea Co". */
export function roleLabel(user: StaffUser, actingAs: ActingAs | null = null): string {
  if (user.kind === "admin") return actingAs ? `Admin · acting as ${actingAs.name}` : "Admin";
  const role = user.companyRole === "owner" ? "Owner" : "Member";
  return user.company ? `${role} · ${user.company.name}` : role;
}

/** The line under the logo in the menu: which console this is, or whose. */
export function consoleCaption(user: StaffUser, actingAs: ActingAs | null = null): string {
  if (actingAs) return actingAs.name;
  if (user.kind === "admin") return "Admin console";
  return user.company?.name ?? "Company portal";
}
