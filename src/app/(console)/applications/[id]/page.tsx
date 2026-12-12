import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApplicationDecisions } from "@/components/applications/ApplicationDecisions";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { DetailSkeleton } from "@/components/shell/Skeletons";
import { ErrorState, Facts, LocalTime, Notice, Panel, StatusBadge } from "@/components/ui";
import { getApplication } from "@/lib/api/company-data";
import { applicationStatus } from "@/lib/companies/labels";
import { bandLabel, countryName, humanize } from "@/lib/utils/format";
import type { ApplicationDetail } from "@/types/companies";

export const metadata: Metadata = { title: "Application" };

/** One company application, and the decision on it (flow F2). */
export default function ApplicationPage({ params }: PageProps<"/applications/[id]">) {
  return <SignedIn fallback={<DetailSkeleton tiles={false} />} area="admin" permission="application.review">{() => <Application params={params} />}</SignedIn>;
}

async function Application({ params }: { params: PageProps<"/applications/[id]">["params"] }) {
  const { id } = await params;
  const res = await getApplication(id);
  if (!res.ok && res.status === 404) notFound();

  if (!res.ok) {
    return (
      <ConsolePage>
        <PageHeader title="Application" back={{ href: "/applications", label: "Applications" }} />
        <ErrorState title="This application didn't load" message={res.error.message} />
      </ConsolePage>
    );
  }

  const a = res.data;
  const status = applicationStatus(a.status);
  const open = a.status === "received" || a.status === "waiting_for_company";

  return (
    <ConsolePage>
      <PageHeader
        title={a.company.name}
        back={{ href: "/applications", label: "Applications" }}
        meta={
          <>
            <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
            <span className="tabular">{a.reference}</span>
            <span>
              Received <LocalTime iso={a.receivedAt} />
            </span>
          </>
        }
      />

      <div className="mt-6 flex flex-col gap-6">
        <Outcome application={a} />
        {/* Only while it waits for a decision: afterwards the outcome says what happened, and an approved one would list its own new company. */}
        {open && a.duplicates.length > 0 && <Duplicates application={a} />}

        {open && <ApplicationDecisions application={a} />}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="Company" className="min-w-0">
            <Facts
              items={[
                { label: "Registered name", value: a.company.name },
                { label: "Country", value: countryName(a.company.country) },
                { label: "Registration number", value: <span className="tabular">{a.company.registrationNumber}</span> },
                {
                  label: "Website",
                  value: a.company.website ? (
                    <a href={a.company.website} target="_blank" rel="noopener noreferrer" className="underline decoration-green-500 decoration-2 underline-offset-4">
                      {a.company.website.replace(/^https?:\/\//, "")}
                    </a>
                  ) : (
                    "None given"
                  ),
                },
                { label: "Sector", value: humanize(a.company.sector) },
                { label: "Yearly revenue", value: bandLabel(a.company.annualRevenueBand) },
                { label: "Wants to raise", value: bandLabel(a.company.raiseBand) },
              ]}
            />
          </Panel>
          <Panel title="Contact" className="min-w-0">
            <Facts
              items={[
                { label: "Name", value: a.contact.fullName },
                { label: "Job title", value: a.contact.jobTitle },
                { label: "Email", value: <a href={`mailto:${a.contact.email}`} className="underline underline-offset-4">{a.contact.email}</a> },
                { label: "Phone", value: <a href={`tel:${a.contact.phone}`} className="tabular underline underline-offset-4">{a.contact.phone}</a> },
              ]}
            />
          </Panel>
        </div>
      </div>
    </ConsolePage>
  );
}

/** What has happened so far: the question asked, the decision and who made it. */
function Outcome({ application: a }: { application: ApplicationDetail }) {
  const by = a.decidedBy ? ` by ${a.decidedBy.name}` : "";
  return (
    <>
      {a.infoRequest && (
        <Notice tone={a.infoRequest.answeredAt ? "info" : "caution"}>
          <span className="font-semibold">
            {a.infoRequest.answeredAt ? "The company answered your question" : "Waiting for the company to answer"}
          </span>
          {" · asked "}
          <LocalTime iso={a.infoRequest.askedAt} />
          <span className="mt-1 block whitespace-pre-line">“{a.infoRequest.message}”</span>
        </Notice>
      )}
      {a.status === "approved" && (
        <Notice tone="success">
          Approved{by}
          {a.decidedAt && (
            <>
              {" on "}
              <LocalTime iso={a.decidedAt} />
            </>
          )}
          .{" "}
          {a.companyId && (
            <Link href={`/companies/${encodeURIComponent(a.companyId)}`} className="font-semibold underline underline-offset-4">
              Open the company
            </Link>
          )}
        </Notice>
      )}
      {a.status === "rejected" && (
        <Notice tone="caution">
          Rejected{by}. Reason sent to the company: “{a.rejectionReason}”
        </Notice>
      )}
      {a.status === "duplicate" && (
        <Notice>
          Closed as a duplicate{by}.
          {a.duplicateOfId && (
            <>
              {" "}
              <Link href={`/applications/${encodeURIComponent(a.duplicateOfId)}`} className="font-semibold underline underline-offset-4">
                Open the original
              </Link>
            </>
          )}
        </Notice>
      )}
    </>
  );
}

/** The same company may already be here (flow F2): same registration number, website or email. */
function Duplicates({ application: a }: { application: ApplicationDetail }) {
  return (
    <Notice tone="caution">
      <span className="font-semibold">This may already be on Unisonex.</span>
      <ul className="mt-2 flex flex-col gap-1.5">
        {a.duplicates.map((d) => (
          <li key={`${d.kind}-${d.id}`}>
            <Link
              href={d.kind === "company" ? `/companies/${encodeURIComponent(d.id)}` : `/applications/${encodeURIComponent(d.id)}`}
              className="font-medium underline underline-offset-4"
            >
              {d.kind === "company" ? "Company" : "Application"}: {d.name}
            </Link>{" "}
            ({humanize(d.status)}) · same {d.matchedOn.map((m) => matchLabel[m] ?? humanize(m)).join(", ")}
          </li>
        ))}
      </ul>
    </Notice>
  );
}

const matchLabel: Record<string, string> = {
  registrationNumber: "registration number",
  website: "website",
  websiteDomain: "website",
  contactEmail: "contact email",
  email: "contact email",
};
