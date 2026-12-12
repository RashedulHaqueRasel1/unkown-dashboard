import type { Metadata } from "next";
import Link from "next/link";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { Pagination } from "@/components/tables/Pagination";
import { SearchBar } from "@/components/tables/SearchBar";
import { ButtonLink, DataTable, EmptyState, ErrorState, Icon, LocalTime, StatGrid, StatTile, StatusBadge, type Column } from "@/components/ui";
import { getKycQueue } from "@/lib/api/investor-data";
import { initials, queueStats } from "@/lib/investors/kyc-review";
import { DOCUMENT_TYPES, KYC_LATE_HOURS, KYC_QUEUE_STATUSES, kycWaitTone, waitingHoursText } from "@/lib/investors/labels";
import { listHref, parseListQuery } from "@/lib/tables/query";
import { cn } from "@/lib/utils/cn";
import { countries } from "@/lib/utils/countries";
import { countryName } from "@/lib/utils/format";
import type { KycQueueItem, KycStatus } from "@/types/investors";

export const metadata: Metadata = { title: "Identity checks" };

type QueueStatus = Exclude<KycStatus, "not_started">;

const PATH = "/identity-checks";
const statusOf = (value: unknown): QueueStatus => (value === "approved" || value === "rejected" ? value : "pending");

const DOCUMENT_OPTIONS = Object.entries(DOCUMENT_TYPES).map(([value, label]) => ({ value, label }));
const COUNTRY_OPTIONS = countries.map((c) => ({ value: c.code, label: c.name }));
const KYC_FILTER_RULES = { documentType: DOCUMENT_OPTIONS.map((o) => o.value), country: (v: string) => /^[A-Z]{2}$/.test(v) };
const KYC_FILTERS = [
  { key: "documentType", label: "Documents", type: "select" as const, options: DOCUMENT_OPTIONS },
  { key: "country", label: "Countries", type: "select" as const, options: COUNTRY_OPTIONS },
];
const QUEUES: QueueStatus[] = ["pending", "approved", "rejected"];

/**
 * The identity-check queue (flow F11, A75): oldest first, so nothing waits
 * past the investor app's 24-hour promise. Over 20 hours shows red.
 */
export default function IdentityChecksPage({ searchParams }: PageProps<"/identity-checks">) {
  return <SignedIn area="admin" permission="kyc.review">{() => <Queue searchParams={searchParams} />}</SignedIn>;
}

async function Queue({ searchParams }: { searchParams: PageProps<"/identity-checks">["searchParams"] }) {
  const query = parseListQuery(await searchParams, { statuses: ["approved", "rejected"], sorts: [], filters: KYC_FILTER_RULES });
  const status = statusOf(query.status);
  const f = query.filters ?? {};
  const filtered = Boolean(query.q || f.documentType || f.country);
  // The open tab's page as searched, plus the first page of each tab for the counts and numbers above.
  const [res, ...firsts] = await Promise.all([
    getKycQueue(status, query.cursor, query.q, f.documentType ?? null, f.country ?? null, query.limit),
    ...QUEUES.map((s) => getKycQueue(s, null)),
  ]);
  const totals = Object.fromEntries(QUEUES.map((s, i) => [s, firsts[i].ok ? (firsts[i].data.total ?? firsts[i].data.data.length) : null])) as Record<QueueStatus, number | null>;
  const pendingFirst = firsts[0];
  const stats = pendingFirst.ok ? queueStats(pendingFirst.data.data) : null;
  const oldest = pendingFirst.ok ? (pendingFirst.data.data[0] ?? null) : null;

  const href = (s: QueueStatus) => listHref(PATH, query, { status: s === "pending" ? null : s });
  const waiting = status === "pending";
  const review = (k: KycQueueItem) => `/identity-checks/${encodeURIComponent(k.investorId)}`;

  const columns: Column<KycQueueItem>[] = [
    {
      key: "name",
      header: "Investor",
      cell: (k) => (
        <span className="flex items-center gap-3">
          <span aria-hidden="true" className="hidden size-9 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-xs font-bold text-navy-800 sm:flex">
            {initials(k.fullName)}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="font-semibold text-ink-900">{k.fullName}</span>
            {k.flags.length > 0 ? (
              <span className="text-[13px] font-medium text-danger-700">{k.flags[0].message}</span>
            ) : (
              <span className="text-[13px] text-ink-500">
                Sent <LocalTime iso={k.submittedAt} />
              </span>
            )}
          </span>
        </span>
      ),
    },
    {
      key: "document",
      header: "Document",
      cell: (k) =>
        k.documentType ? (
          <span className="inline-flex items-center gap-2 text-ink-700">
            <Icon name="document" className="size-4 text-ink-400" />
            {DOCUMENT_TYPES[k.documentType]}
          </span>
        ) : (
          "—"
        ),
      hideOnPhone: true,
    },
    {
      key: "country",
      header: "Country",
      cell: (k) => (k.country ? <span className="text-ink-700">{countryName(k.country)}</span> : "—"),
      hideOnPhone: true,
    },
    {
      key: "waiting",
      header: waiting ? "Waiting" : "Waited",
      cell: (k) => <StatusBadge tone={waiting ? kycWaitTone(k.waitingHours) : "neutral"}>{waitingHoursText(k.waitingHours)}</StatusBadge>,
    },
    {
      key: "open",
      header: "",
      className: "w-px",
      hideOnPhone: true,
      cell: () => (
        <span className="inline-flex items-center gap-1 text-sm font-semibold whitespace-nowrap text-green-700">
          {waiting ? "Review" : "Open"}
          <Icon name="chevronRight" className="size-4" />
        </span>
      ),
    },
  ];

  return (
    <ConsolePage>
      <PageHeader
        title="Identity checks"
        meta={`Oldest first. Investors are told it's taking longer than usual after 24 hours, so anything over ${KYC_LATE_HOURS} hours is red.`}
        actions={
          oldest ? (
            <ButtonLink href={review(oldest)} tone="primary">
              <Icon name="fingerprint" className="size-4" />
              Review the oldest
            </ButtonLink>
          ) : null
        }
      />

      {pendingFirst.ok && stats && (
        <StatGrid className="mt-6">
          <StatTile label="Waiting" value={totals.pending ?? 0} hint="Not decided yet" icon="fingerprint" tone="green" />
          <StatTile
            label={`Over ${KYC_LATE_HOURS} hours`}
            value={stats.late}
            hint={stats.late ? "Review these first" : "Nothing running late"}
            icon="alert"
            tone={stats.late ? "danger" : "navy"}
          />
          <StatTile label="Oldest waiting" value={stats.oldestHours === null ? "—" : waitingHoursText(stats.oldestHours)} hint={oldest ? oldest.fullName : "Queue is empty"} icon="clock" />
          <StatTile label="Decided" value={(totals.approved ?? 0) + (totals.rejected ?? 0)} hint={`${totals.approved ?? 0} approved · ${totals.rejected ?? 0} rejected`} icon="check" />
        </StatGrid>
      )}

      <nav aria-label="Which checks" className="mt-8 flex gap-1 overflow-x-auto border-b border-mist-200 [scrollbar-width:none]">
        {KYC_QUEUE_STATUSES.map((s) => {
          const current = status === s.value;
          const count = totals[s.value as QueueStatus];
          return (
            <Link
              key={s.value}
              href={href(s.value as QueueStatus)}
              aria-current={current ? "page" : undefined}
              className={cn(
                "relative inline-flex min-h-11 items-center gap-2 px-4 text-sm whitespace-nowrap transition-colors",
                current ? "font-semibold text-ink-900" : "text-ink-500 hover:text-ink-900",
              )}
            >
              {s.label}
              {count !== null && (
                <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold tabular", current ? "bg-navy-900 text-white" : "bg-mist-100 text-ink-500")}>{count}</span>
              )}
              {current && <span aria-hidden="true" className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-green-500" />}
            </Link>
          );
        })}
      </nav>

      <div className="mt-5 flex flex-col gap-4">
        <SearchBar
          pathname={PATH}
          query={query}
          searchLabel="Search by name, username, mobile or investor id"
          filters={KYC_FILTERS}
        />
        {res.ok ? (
          <>
            <DataTable
              caption="Identity checks"
              columns={columns}
              rows={res.data.data}
              rowKey={(k) => k.investorId}
              href={review}
              empty={
                filtered ? (
                  <EmptyState icon="search" title="No checks match">
                    Try another name or number, or clear the filters.
                  </EmptyState>
                ) : (
                  <EmptyState icon="fingerprint" title={waiting ? "All caught up" : "None yet"}>
                    {waiting ? "Nobody is waiting. New identity checks show here, oldest first." : "Decided checks show here."}
                  </EmptyState>
                )
              }
            />
            <Pagination pathname={PATH} query={query} page={res.data} />
          </>
        ) : (
          <ErrorState title="Identity checks didn't load" message={res.error.message} />
        )}
      </div>
    </ConsolePage>
  );
}

