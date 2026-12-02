import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TeamResets } from "@/components/admins/TeamResets";
import { CompanyAdminActions } from "@/components/companies/CompanyAdminActions";
import { TeamTable } from "@/components/companies/TeamTable";
import { FundingActions } from "@/components/treasury/FundingActions";
import { FundingSummary } from "@/components/treasury/FundingSummary";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ErrorState, Facts, LocalTime, Notice, Panel, StatusBadge } from "@/components/ui";
import { getCompany, getTeam } from "@/lib/api/company-data";
import { getAdminProducts } from "@/lib/api/product-data";
import { getCompanyFunding } from "@/lib/api/treasury-data";
import { companyStatus } from "@/lib/companies/labels";
import { can } from "@/lib/permissions";
import { requestTime } from "@/lib/utils/clock";
import { countryName, formatCents, formatDate, formatNumber, humanize } from "@/lib/utils/format";
import type { StaffUser } from "@/types/auth";

export const metadata: Metadata = { title: "Company" };

/** One company for the admin: its details, team, funding, and "Act as this company" (flows F3, F4, F10, F19). */
export default function CompanyPage({ params }: PageProps<"/companies/[id]">) {
  return <SignedIn area="admin" permission="company.manage">{({ user }) => <Company user={user} params={params} />}</SignedIn>;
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
            {c.about && <p className="mt-5 border-t border-ink-900/10 pt-4 text-sm leading-relaxed whitespace-pre-line text-ink-700">{c.about}</p>}
          </Panel>
          <Panel title="On Vestora">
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

/** How many of the company's products the funding forms list. */
const PRODUCT_CHOICES = 100;

/** The company's Funding (flow F19, A120): sent, owed, received; admins with `company.funding` record payments here. */
async function CompanyFunding({ companyId, companyName, canRecord }: { companyId: string; companyName: string; canRecord: boolean }) {
  const [res, products, now] = await Promise.all([
    getCompanyFunding(companyId),
    canRecord ? getAdminProducts({ status: null, q: null, sort: null, cursor: null, limit: PRODUCT_CHOICES, filters: { companyId } }, "reviewStatus") : null,
    requestTime(),
  ]);
  if (!res.ok) return <ErrorState title="Funding didn't load" message={res.error.message} />;
  // The company's products when they load; otherwise the ones its funding already names.
  const choices = products?.ok ? products.data.data.map((p) => ({ id: p.id, name: p.name })) : res.data.byProduct.map((p) => ({ id: p.productId, name: p.name }));
  return <FundingSummary funding={res.data} actions={canRecord ? <FundingActions companyId={companyId} companyName={companyName} products={choices} now={now} /> : undefined} />;
}
