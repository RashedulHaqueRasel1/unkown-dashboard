import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TeamResets } from "@/components/admins/TeamResets";
import { CompanyAdminActions } from "@/components/companies/CompanyAdminActions";
import { TeamTable } from "@/components/companies/TeamTable";
import { CompanyCashActions } from "@/components/treasury/CompanyCashActions";
import { FundingSummary } from "@/components/treasury/FundingSummary";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { DetailSkeleton } from "@/components/shell/Skeletons";
import { ErrorState, Facts, Icon, LocalTime, Notice, Panel, StatGrid, StatTile, StatusBadge } from "@/components/ui";
import { getCompany, getTeam } from "@/lib/api/company-data";
import { getCompanyFunding } from "@/lib/api/treasury-data";
import { TRUST_CHECKS, companyStatus, legalStructureLabel } from "@/lib/companies/labels";
import { can } from "@/lib/permissions";
import { requestTime } from "@/lib/utils/clock";
import { countryName, formatCents, formatDate, formatNumber, humanize, initials } from "@/lib/utils/format";
import type { StaffUser } from "@/types/auth";

export const metadata: Metadata = { title: "Company" };

/** One company for the admin: its details, team, funding, and "Act as this company" (flows F3, F4, F10, F19). */
export default function CompanyPage({ params }: PageProps<"/companies/[id]">) {
  return <SignedIn fallback={<DetailSkeleton />} area="admin" permission="company.manage">{({ user }) => <Company user={user} params={params} />}</SignedIn>;
}

async function Company({ user, params }: { user: StaffUser; params: PageProps<"/companies/[id]">["params"] }) {
  const { id } = await params;
  const [res, team] = await Promise.all([getCompany(id), getTeam(id)]);
  if (!res.ok && res.status === 404) notFound();

  if (!res.ok) {
    return (
      <ConsolePage>
        <PageHeader title="Company" back={{ href: "/companies", label: "Companies" }} />
        <ErrorState title="This company didn't load" message={res.error.message} />
      </ConsolePage>
    );
  }

  const c = res.data;
  const status = companyStatus(c.status);

  return (
    <ConsolePage>
      <PageHeader
        title={c.name}
        back={{ href: "/companies", label: "Companies" }}
        avatar={{ name: c.name, imageUrl: c.logoUrl }}
        meta={
          <>
            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
            {c.verified && <StatusBadge tone="success">Verified</StatusBadge>}
            <span>Joined {formatDate(c.createdAt)}</span>
            {c.applicationId && (
              <Link href={`/applications/${encodeURIComponent(c.applicationId)}`} className="underline underline-offset-4 hover:text-ink-900">
                From its application
              </Link>
            )}
          </>
        }
      />

      <StatGrid className="mt-6">
        <StatTile label="Raised" value={formatCents(c.raisedCents)} hint="Across all its products" icon="coins" tone="green" />
        <StatTile label="Products" value={c.productCount} hint="Listed by this company" icon="layers" />
        <StatTile label="Team" value={team.ok ? team.data.length : null} hint={team.ok ? `${team.data.filter((m) => m.status === "active").length} active` : "Didn't load"} icon="users" />
        <StatTile label="Valuation" value={c.valuationCents === null ? "—" : formatCents(c.valuationCents)} hint={c.foundedYear ? `Founded ${c.foundedYear}` : "No founding year"} icon="chart" />
      </StatGrid>

      <div className="mt-6 flex flex-col gap-6">
        {c.status === "suspended" && (
          <Notice tone="caution">
            Suspended{c.suspendedAt && (
              <>
                {" on "}
                <LocalTime iso={c.suspendedAt} />
              </>
            )}
            {c.suspensionReason ? `: “${c.suspensionReason}”` : "."} Its team can look but not change anything.
          </Notice>
        )}

        <CompanyAdminActions company={c} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Panel title="Details">
            <Facts
              items={[
                { label: "Registration number", value: <span className="tabular">{c.registrationNumber ?? "—"}</span> },
                { label: "Address name", value: c.slug },
                { label: "Website", value: c.website ?? "None given" },
                { label: "Category", value: humanize(c.category) },
                { label: "Countries", value: c.countries.length ? c.countries.map(countryName).join(", ") : "—" },
                { label: "Founded", value: c.foundedYear ?? "—" },
                { label: "Employees", value: c.employees === null ? "—" : formatNumber(c.employees) },
                { label: "Valuation", value: c.valuationCents === null ? "—" : formatCents(c.valuationCents) },
              ]}
            />
            {c.about && <p className="mt-5 border-t border-mist-200 pt-4 text-sm leading-relaxed whitespace-pre-line text-ink-700">{c.about}</p>}
          </Panel>
          <Panel title="On Unisonex">
            <Facts
              items={[
                { label: "Products", value: <span className="tabular">{formatNumber(c.productCount)}</span> },
                { label: "Raised", value: <span className="tabular">{formatCents(c.raisedCents)}</span> },
                { label: "Documents", value: c.documents.length ? c.documents.map((d) => d.title).join(", ") : "None yet" },
                { label: "Where it sells", value: c.salesChannels.length ? c.salesChannels.join(", ") : "—" },
              ]}
            />
          </Panel>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <Panel title="Legal and contact">
            {c.tagline && <p className="mb-5 text-[15px] text-ink-700">{c.tagline}</p>}
            <Facts
              items={[
                { label: "Legal name", value: c.legalName ?? "—" },
                { label: "Legal structure", value: legalStructureLabel(c.legalStructure) ?? "—" },
                { label: "Trade license", value: <span className="tabular">{c.tradeLicenseNumber ?? "—"}</span> },
                { label: "Tax ID (private)", value: <span className="tabular">{c.taxId ?? "—"}</span> },
                { label: "Head office", value: [c.address.line, c.address.city, c.address.postalCode, c.address.country && countryName(c.address.country)].filter(Boolean).join(", ") || "—" },
                { label: "Public email", value: c.contactEmail ?? "—" },
                { label: "Public phone", value: <span className="tabular">{c.contactPhone ?? "—"}</span> },
                { label: "Social pages", value: Object.keys(c.socialLinks).length ? Object.keys(c.socialLinks).map(humanize).join(", ") : "—" },
                { label: "Last year's revenue", value: c.annualRevenueCents === null ? "—" : <span className="tabular">{formatCents(c.annualRevenueCents)}</span> },
                { label: "Auditor", value: c.auditor ?? "—" },
                { label: "Main bank", value: c.bankName ?? "—" },
                { label: "Certifications", value: c.certifications.length ? c.certifications.join(", ") : "—" },
              ]}
            />
          </Panel>
          <div className="flex flex-col gap-6">
            <Panel title="Checked by Unisonex" actions={<span className="tabular text-sm text-ink-500">{c.trustChecks.length} of {TRUST_CHECKS.length}</span>}>
              <ul className="flex flex-col gap-2 text-sm">
                {TRUST_CHECKS.map((t) => {
                  const done = c.trustChecks.includes(t.value);
                  return (
                    <li key={t.value} className="flex items-center gap-2.5">
                      <span className={done ? "flex size-5 items-center justify-center rounded-full bg-green-50 text-green-700" : "flex size-5 items-center justify-center rounded-full border border-mist-300 text-transparent"} aria-hidden="true">
                        <Icon name="check" className="size-3.5" />
                      </span>
                      <span className={done ? "text-ink-900" : "text-ink-500"}>{t.label}</span>
                      <span className="sr-only">{done ? "checked" : "not checked"}</span>
                    </li>
                  );
                })}
              </ul>
            </Panel>
            <Panel title="Leadership">
              {c.leaders.length ? (
                <ul className="flex flex-col gap-3">
                  {c.leaders.map((l, i) => (
                    <li key={`${l.name}-${i}`} className="flex items-center gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-sm font-semibold text-white" aria-hidden="true">
                        {initials(l.name)}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-ink-900">{l.name}</span>
                        <span className="block truncate text-sm text-ink-500">{l.role}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-500">No one named yet. The owner adds them on the company profile.</p>
              )}
            </Panel>
          </div>
        </div>

        <Panel title="Team">
          {team.ok ? (
            can(user, "admin.manage") ? (
              <TeamResets members={team.data} />
            ) : (
              <TeamTable members={team.data} />
            )
          ) : (
            <ErrorState title="The team didn't load" message={team.error.message} />
          )}
        </Panel>

        {can(user, "treasury.read") && <CompanyFunding companyId={c.id} companyName={c.name} canRecord={can(user, "company.funding")} />}
      </div>
    </ConsolePage>
  );
}


/** The company's Funding (flow F19, A120): sent, owed, received; admins with `company.funding` record payments here. */
async function CompanyFunding({ companyId, companyName, canRecord }: { companyId: string; companyName: string; canRecord: boolean }) {
  const [res, now] = await Promise.all([getCompanyFunding(companyId), requestTime()]);
  if (!res.ok) return <ErrorState title="Funding didn't load" message={res.error.message} />;
  // Pay and Add dollars: cash, recorded against one of the company's rounds
  return <FundingSummary funding={res.data} actions={canRecord ? <CompanyCashActions companyName={companyName} rounds={res.data.rounds} now={now} /> : undefined} />;
}
