/** The investor page's sections, each its own address so a tab opens at once and can be shared. */
export const INVESTOR_TABS = [
  { key: null, label: "Profile" },
  { key: "kyc", label: "Identity check" },
  { key: "wallet", label: "Wallet" },
  { key: "investments", label: "Investments" },
  { key: "devices", label: "Devices" },
  { key: "notes", label: "Notes" },
  { key: "activity", label: "Activity" },
] as const;

export type InvestorTab = Exclude<(typeof INVESTOR_TABS)[number]["key"], null>;

export const INVESTOR_TAB_KEYS: readonly InvestorTab[] = INVESTOR_TABS.map((t) => t.key).filter((k): k is InvestorTab => k !== null);

/** `/investors/:id` for the profile, `/investors/:id/wallet` and so on for the rest. */
export const investorTabHref = (id: string, tab: InvestorTab | null) => `/investors/${encodeURIComponent(id)}${tab ? `/${tab}` : ""}`;
