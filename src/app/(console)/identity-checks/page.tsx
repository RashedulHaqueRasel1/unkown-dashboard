import type { Metadata } from "next";
import Link from "next/link";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ButtonLink, DataTable, EmptyState, ErrorState, StatusBadge, type Column } from "@/components/ui";
import { getKycQueue } from "@/lib/api/investor-data";
import { DOCUMENT_TYPES, KYC_LATE_HOURS, KYC_QUEUE_STATUSES, kycWaitTone, waitingHoursText } from "@/lib/investors/labels";
import { cn } from "@/lib/utils/cn";
import { countryName } from "@/lib/utils/format";
import type { KycQueueItem, KycStatus } from "@/types/investors";

export const metadata: Metadata = { title: "Identity checks" };

type QueueStatus = Exclude<KycStatus, "not_started">;

const statusOf = (value: unknown): QueueStatus => (value === "approved" || value === "rejected" ? value : "pending");

/**
 * The identity-check queue (flow F11, A75): oldest first, so nothing waits
 * past the investor app's 24-hour promise. Over 20 hours shows red.
 */
export default function IdentityChecksPage({ searchParams }: PageProps<"/identity-checks">) {
  return <SignedIn area="admin" permission="kyc.review">{() => <Queue searchParams={searchParams} />}</SignedIn>;
}

async function Queue({ searchParams }: { searchParams: PageProps<"/identity-checks">["searchParams"] }) {
  const query = await searchParams;
  const status = statusOf(query.status);
  const cursor = typeof query.cursor === "string" ? query.cursor.slice(0, 500) : null;
  const res = await getKycQueue(status, cursor);
  const href = (s: QueueStatus) => (s === "pending" ? "/identity-checks" : `/identity-checks?status=${s}`);
  const waiting = status === "pending";

  const columns: Column<KycQueueItem>[] = [
    {
      key: "name",
      header: "Investor",
      cell: (k) => (
        <span className="flex flex-col">
          <span className="font-medium text-ink-900">{k.fullName}</span>
          {k.flags.length > 0 && <span className="text-[13px] font-medium text-danger-700">{k.flags[0].message}</span>}
        </span>
      ),
    },
    { key: "document", header: "Document", cell: (k) => (k.documentType ? DOCUMENT_TYPES[k.documentType] : "—"), hideOnPhone: true },
    { key: "country", header: "Country", cell: (k) => (k.country ? countryName(k.country) : "—"), hideOnPhone: true },
    {
      key: "waiting",
      header: waiting ? "Waiting" : "Waited",
      cell: (k) => <StatusBadge tone={waiting ? kycWaitTone(k.waitingHours) : "neutral"}>{waitingHoursText(k.waitingHours)}</StatusBadge>,
    },
  ];

  return (
    <ConsolePage>
      <PageHeader title="Identity checks" meta={`Oldest first. Investors are told it's taking longer than usual after 24 hours, so anything over ${KYC_LATE_HOURS} hours is red.`} />
      <nav aria-label="Which checks" className="mt-6 flex flex-wrap gap-2">
        {KYC_QUEUE_STATUSES.map((s) => (
          <Link
            key={s.value}
            href={href(s.value as QueueStatus)}
            aria-current={status === s.value ? "page" : undefined}
            className={cn(
              "inline-flex min-h-11 items-center rounded-full px-4 text-sm whitespace-nowrap",
              status === s.value ? "bg-pine-900 font-semibold text-white" : "text-ink-500 hover:bg-sand-100 hover:text-ink-900",
            )}
          >
            {s.label}
          </Link>
        ))}
      </nav>
      <div className="mt-5 flex flex-col gap-4">
        {res.ok ? (
          <>
            <DataTable
              caption="Identity checks"
              columns={columns}
              rows={res.data.data}
              rowKey={(k) => k.investorId}
              href={(k) => `/identity-checks/${encodeURIComponent(k.investorId)}`}
              empty={
                <EmptyState icon="fingerprint" title={waiting ? "Nothing waiting" : "None yet"}>
                  {waiting ? "New identity checks show here, oldest first." : "Decided checks show here."}
                </EmptyState>
              }
            />
            {res.data.nextCursor && (
              <div>
                <ButtonLink href={`${href(status)}${status === "pending" ? "?" : "&"}cursor=${encodeURIComponent(res.data.nextCursor)}`}>Next page</ButtonLink>
              </div>
            )}
          </>
        ) : (
          <ErrorState title="Identity checks didn't load" message={res.error.message} />
        )}
      </div>
    </ConsolePage>
  );
}
