import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PanelsSkeleton } from "@/components/investors/InvestorSkeletons";
import { SignedIn } from "@/components/shell/SignedIn";
import { ErrorState, Facts, LocalTime, Panel } from "@/components/ui";
import { getInvestor } from "@/lib/api/investor-data";
import { INVESTOR_TAB_KEYS as TAB_KEYS, investorTabHref } from "@/lib/investors/tabs";
import { countryName, formatDate } from "@/lib/utils/format";

export const metadata: Metadata = { title: "Investor" };

/** Profile: contact details and counts. Opening it shows phone, email and address in full, so the API audits it. */
export default function InvestorProfilePage({ params, searchParams }: PageProps<"/investors/[id]">) {
  return (
    <SignedIn area="admin" permission="investor.read" fallback={<PanelsSkeleton />}>
      {() => <Profile params={params} searchParams={searchParams} />}
    </SignedIn>
  );
}

async function Profile({ params, searchParams }: Pick<PageProps<"/investors/[id]">, "params" | "searchParams">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  // Old links used ?tab=wallet; each tab has its own address now.
  const tab = TAB_KEYS.find((k) => k === query.tab);
  if (tab) redirect(`${investorTabHref(id, tab)}${typeof query.cursor === "string" ? `?cursor=${encodeURIComponent(query.cursor)}` : ""}`);

  const res = await getInvestor(id);
  if (!res.ok) return res.status === 404 ? null : <ErrorState title="The profile didn't load" message={res.error.message} />;
  const i = res.data;
  const address = i.address ? [i.address.line1, i.address.line2, i.address.city, i.address.postcode, countryName(i.address.country)].filter(Boolean).join(", ") : null;
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Panel title="Details">
        <Facts
          items={[
            { label: "Phone", value: <span className="tabular">{i.phone ?? "—"}</span> },
            { label: "Email", value: i.email ?? "—" },
            { label: "Username", value: i.username ?? "—" },
            { label: "Country", value: i.country ? countryName(i.country) : "—" },
            { label: "Date of birth", value: i.dateOfBirth ? formatDate(`${i.dateOfBirth}T12:00:00Z`) : "—" },
            { label: "Address", value: address ?? "—" },
            { label: "Two-step sign-in", value: i.twoFactorEnabled ? "On" : "Off" },
            { label: "Last seen", value: i.lastSeenAt ? <LocalTime iso={i.lastSeenAt} /> : "Never" },
          ]}
        />
      </Panel>
      <Panel title="On Unisonex">
        <Facts
          items={[
            { label: "Investments", value: <span className="tabular">{i.counts.investments}</span> },
            { label: "Deposits", value: <span className="tabular">{i.counts.deposits}</span> },
            { label: "Withdrawals", value: <span className="tabular">{i.counts.withdrawals}</span> },
            { label: "Admins acting as them", value: <span className="tabular">{i.counts.openActAsSessions}</span> },
          ]}
        />
      </Panel>
    </div>
  );
}
