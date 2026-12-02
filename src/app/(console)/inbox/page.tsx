import type { Metadata } from "next";
import Link from "next/link";
import { MarkSeen } from "@/components/dashboard/MarkSeen";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ButtonLink, EmptyState, ErrorState, StatusBadge } from "@/components/ui";
import { getInbox } from "@/lib/api/dashboard-data";
import { INBOX_TABS, LEVELS, inboxHref, inboxHrefFor, inboxType } from "@/lib/dashboard/labels";
import { cn } from "@/lib/utils/cn";
import { requestTime } from "@/lib/utils/clock";
import { waitingFor } from "@/lib/utils/format";
import type { InboxCounts, InboxItem, InboxType } from "@/types/dashboard";

export const metadata: Metadata = { title: "Inbox" };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/**
 * Everything waiting for an admin in one list (plan section 6, A113): a
 * company's own pause first, then the oldest. "Review" opens the screen where
 * it is decided; the KYC and withdrawal screens move on to the next one.
 */
export default function InboxPage({ searchParams }: PageProps<"/inbox">) {
  return <SignedIn area="admin" permission="dashboard.read">{() => <Inbox searchParams={searchParams} />}</SignedIn>;
}

async function Inbox({ searchParams }: { searchParams: PageProps<"/inbox">["searchParams"] }) {
  const params = await searchParams;
  const type = inboxType(first(params.type));
  const cursor = first(params.cursor)?.slice(0, 500) || null;
  const [res, now] = await Promise.all([getInbox(type, cursor), requestTime()]);

  return (
    <ConsolePage>
      <PageHeader title="Inbox" meta="Paused by a company comes first, then whatever has waited longest. “Over time” is past its time target; “Now” needs you at once. Press j and k to move down and up the list." />
      <Tabs current={type} counts={res.ok ? res.data.counts : null} />
      <div className="mt-6 flex flex-col gap-4">
        {res.ok ? (
          <>
            {res.data.data.length ? (
              <ul className="divide-y divide-ink-900/10 rounded-2xl border border-ink-900/10">
                {res.data.data.map((item) => (
                  <Row key={`${item.type}-${item.id}`} item={item} now={now} />
                ))}
              </ul>
            ) : (
              <div className="rounded-2xl border border-ink-900/10">
                <EmptyState icon="inbox" title={type ? "Nothing of this kind is waiting" : "Nothing is waiting"}>
                  New applications, reviews, identity checks and withdrawals show here as they come in.
                </EmptyState>
              </div>
            )}
            {res.data.nextCursor && (
              <div>
                <ButtonLink href={`${inboxHrefFor(type)}${type ? "&" : "?"}cursor=${encodeURIComponent(res.data.nextCursor)}`}>More</ButtonLink>
              </div>
            )}
          </>
        ) : (
          <ErrorState title="The inbox didn't load" message={res.error.message} />
        )}
      </div>
    </ConsolePage>
  );
}

function Tabs({ current, counts }: { current: InboxType | null; counts: InboxCounts | null }) {
  return (
    <nav aria-label="Inbox lists" className="mt-6 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-ink-900/10">
      {INBOX_TABS.map((t) => {
        const count = counts ? counts[t.value ?? "all"] : null;
        return (
          <Link
            key={t.label}
            href={inboxHrefFor(t.value)}
            aria-current={current === t.value ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex min-h-11 items-center gap-2 border-b-2 px-4 text-sm font-medium whitespace-nowrap",
              current === t.value ? "border-pine-900 text-ink-900" : "border-transparent text-ink-500 hover:text-ink-900",
            )}
          >
            {t.label}
            {count !== null && count > 0 && <span className="rounded-full bg-sand-100 px-2 text-xs tabular text-ink-700">{count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

function Row({ item, now }: { item: InboxItem; now: number }) {
  const level = LEVELS[item.level];
  return (
    <li className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
      <div className="flex shrink-0 items-center gap-2 sm:w-28 sm:flex-col sm:items-start sm:gap-1">
        {item.type === "company_pause" ? <StatusBadge tone="danger">Paused</StatusBadge> : level ? <StatusBadge tone={level.tone}>{level.label}</StatusBadge> : null}
        <span className={cn("text-sm whitespace-nowrap tabular", item.level === "normal" ? "text-ink-500" : "font-medium text-ink-900")}>{waitingFor(item.since, now)}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-medium text-ink-900">{item.title}</p>
        {item.subtitle && <p className="mt-0.5 text-sm text-ink-500">{item.subtitle}</p>}
      </div>
      <div className="flex flex-wrap items-start gap-2">
        {item.type === "company_pause" && <MarkSeen productId={item.link.id} />}
        <ButtonLink href={inboxHref(item)} tone="primary" shortcut="row">
          Review
        </ButtonLink>
      </div>
    </li>
  );
}
