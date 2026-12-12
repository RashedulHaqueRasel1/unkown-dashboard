import Link from "next/link";
import type { ReactNode } from "react";
import { DataTable, EmptyState, Icon, LocalTime, Panel, StatusBadge, type Column, type IconName } from "@/components/ui";
import { WAITING, fundedPercent, inboxHrefFor, productHref, toDoHref, waitingText } from "@/lib/dashboard/labels";
import { campaignStatus, productStatus } from "@/lib/products/labels";
import { cn } from "@/lib/utils/cn";
import { formatCents, humanize, waitingFor } from "@/lib/utils/format";
import type { AdminDashboard, CompanyDashboard, CompanyProductRow, InboxType, LiveCampaign } from "@/types/dashboard";

/** The parts of the admin and company Dashboards (plan section 6, A112, A114). */

/** One figure in a row of tiles: "Invested now $1,240,500", with its icon in a brand block. */
export function Stat({ label, value, hint, icon, accent = false }: { label: string; value: string; hint?: string; icon?: IconName; accent?: boolean }) {
  return (
    <div className="card flex items-start justify-between gap-4 p-5">
      <div className="min-w-0">
        <p className="label-caps text-ink-400">{label}</p>
        <p className="mt-2 truncate font-heading text-[26px] leading-tight font-bold text-ink-900 tabular">{value}</p>
        {hint && <p className="mt-1 text-xs text-ink-500">{hint}</p>}
      </div>
      {icon && (
        <span
          aria-hidden="true"
          className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", accent ? "bg-green-50 text-green-700" : "bg-navy-50 text-navy-800")}
        >
          <Icon name={icon} className="size-5" strokeWidth={1.8} />
        </span>
      )}
    </div>
  );
}

export function Stats({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{children}</div>;
}

/** "Waiting for you": each kind of work, with its count, opening its inbox tab. */
export function Waiting({ data }: { data: Pick<AdminDashboard, "waiting"> }) {
  const rows = WAITING.filter((w) => data.waiting[w.key] > 0);
  return (
    <Panel
      title="Waiting for you"
      actions={
        <Link href="/inbox" className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-green-700 hover:text-green-800">
          Open inbox <Icon name="arrowRight" className="size-4" />
        </Link>
      }
    >
      {rows.length ? (
        <ul className="flex flex-wrap gap-2">
          {rows.map((w) => (
            <li key={w.key}>
              <Link
                href={inboxHrefFor(w.type)}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-xl border px-4 text-sm font-medium",
                  w.key === "companyPauses" ? "border-danger-700/30 bg-danger-50 text-danger-700" : "border-mist-200 bg-mist-50 text-ink-900 hover:border-navy-200 hover:bg-navy-50",
                )}
              >
                {waitingText(data.waiting[w.key], w)}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-500">Nothing is waiting. New work shows here as it comes in.</p>
      )}
    </Panel>
  );
}

type Line = { key: string; text: ReactNode; href: string | null; tone: "danger" | "caution" };

/** "Needs attention": what's late or off, each leading to where it is fixed. */
export function Attention({ data, now }: { data: Pick<AdminDashboard, "attention">; now: number }) {
  const a = data.attention;
  const lines: Line[] = [
    ...(a.ledgerBalanced === false ? [{ key: "ledger", text: "The last balance check found the accounts off. Don't record anything until it's understood.", href: "/treasury", tone: "danger" as const }] : []),
    ...(a.reserveLow ? [{ key: "reserve", text: "The reserve fund is under its alert limit.", href: "/treasury", tone: "danger" as const }] : []),
    ...a.dataLate.map((d) => ({
      key: `late-${d.productId}`,
      text: `Sales data late: ${d.name} (${waitingFor(d.lateSince, now)})`,
      href: productHref(d.productId, d.companyId, "sales", "/sales-data"),
      tone: "caution" as const,
    })),
    ...(a.depositsConfirmingOver1h ? [{ key: "deposits", text: `Deposits confirming for over an hour: ${a.depositsConfirmingOver1h}`, href: "/deposits?status=stuck", tone: "caution" as const }] : []),
    ...(a.unansweredOver48h ? [{ key: "questions", text: `Questions unanswered for over 48 hours: ${a.unansweredOver48h}`, href: null, tone: "caution" as const }] : []),
    ...(a.companiesBehind ? [{ key: "behind", text: `Companies behind on their profit share: ${a.companiesBehind}`, href: "/treasury", tone: "caution" as const }] : []),
    ...(a.oldestWaiting
      ? [
          {
            key: "oldest",
            text: `Oldest waiting: ${humanize(a.oldestWaiting.kind).toLowerCase()}, ${waitingFor(a.oldestWaiting.since, now)}`,
            href: WAITING.some((w) => w.type === a.oldestWaiting!.kind) ? inboxHrefFor(a.oldestWaiting.kind as InboxType) : "/inbox",
            tone: "caution" as const,
          },
        ]
      : []),
  ];

  return (
    <Panel title="Needs attention">
      {lines.length ? (
        <ul className="divide-y divide-mist-200">
          {lines.map((l) => {
            const body = (
              <>
                <Icon name="alert" className={cn("size-[18px] shrink-0", l.tone === "danger" ? "text-danger-700" : "text-caution-700")} />
                <span className="flex-1">{l.text}</span>
                {l.href && <Icon name="chevronRight" className="size-4 text-ink-400" />}
              </>
            );
            return (
              <li key={l.key}>
                {l.href ? (
                  <Link href={l.href} className="flex min-h-11 items-center gap-3 py-2 text-sm text-ink-900 hover:underline">
                    {body}
                  </Link>
                ) : (
                  <p className="flex min-h-11 items-center gap-3 py-2 text-sm text-ink-900">{body}</p>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-ink-500">Nothing needs attention. Late data, slow deposits and money checks show here.</p>
      )}
    </Panel>
  );
}

function Funded({ pool, cap }: { pool: number; cap: number | null }) {
  const percent = fundedPercent(pool, cap);
  return (
    <span className="flex flex-col gap-1">
      <span className="tabular">
        {formatCents(pool)}
        {percent !== null && <span className="text-ink-500">{` · ${percent}%`}</span>}
      </span>
      {percent !== null && (
        <span aria-hidden="true" className="h-1.5 w-28 overflow-hidden rounded-full bg-mist-100">
          <span className="block h-full rounded-full bg-green-500" style={{ width: `${percent}%` }} />
        </span>
      )}
    </span>
  );
}

/** Live, paused and fully funded campaigns, ending soonest first. */
export function LiveCampaigns({ rows }: { rows: LiveCampaign[] }) {
  const columns: Column<LiveCampaign>[] = [
    {
      key: "name",
      header: "Product",
      cell: (c) => (
        <span className="flex flex-col">
          <span className="font-medium text-ink-900">{c.name}</span>
          <span className="text-[13px] text-ink-500">{c.companyName}</span>
        </span>
      ),
    },
    { key: "funded", header: "Raised", cell: (c) => <Funded pool={c.poolCents} cap={c.targetCapCents} /> },
    { key: "status", header: "Status", cell: (c) => <StatusBadge tone={campaignStatus(c.status).tone}>{campaignStatus(c.status).label}</StatusBadge> },
    { key: "ends", header: "Ends", cell: (c) => (c.endsAt ? <LocalTime iso={c.endsAt} /> : "—"), hideOnPhone: true },
  ];
  return (
    <Panel title="Live campaigns">
      <DataTable
        caption="Live campaigns"
        columns={columns}
        rows={rows}
        rowKey={(c) => c.productId}
        href={(c) => productHref(c.productId, c.companyId, "campaign", "/campaigns")}
        empty={<EmptyState icon="chart" title="No live campaigns">Campaigns show here while they take money.</EmptyState>}
      />
    </Panel>
  );
}

/** The company's "To do": what it should do next, each leading to where it is done. */
export function ToDoList({ data }: { data: CompanyDashboard }) {
  return (
    <Panel title="To do">
      {data.toDo.length ? (
        <ul className="divide-y divide-mist-200">
          {data.toDo.map((t, i) => {
            const href = toDoHref(t);
            const body = (
              <>
                <span className="flex-1">
                  {t.text}
                  {t.dueAt && (
                    <span className="text-ink-500">
                      {" "}
                      (due <LocalTime iso={t.dueAt} />)
                    </span>
                  )}
                </span>
                {href && <Icon name="chevronRight" className="size-4 text-ink-400" />}
              </>
            );
            return (
              <li key={`${t.kind}-${t.productId ?? t.requestId ?? i}`}>
                {href ? (
                  <Link href={href} className="flex min-h-11 items-center gap-3 py-2 text-sm text-ink-900 hover:underline">
                    {body}
                  </Link>
                ) : (
                  <p className="flex min-h-11 items-center gap-3 py-2 text-sm text-ink-900">{body}</p>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-ink-500">Nothing to do right now. Sales data that&apos;s due and questions waiting for an answer show here.</p>
      )}
    </Panel>
  );
}

/** The company's products, with how far each campaign got. */
export function CompanyProducts({ rows }: { rows: CompanyProductRow[] }) {
  const columns: Column<CompanyProductRow>[] = [
    { key: "name", header: "Product", cell: (p) => <span className="font-medium text-ink-900">{p.name}</span> },
    {
      key: "status",
      header: "Status",
      cell: (p) => {
        const s = productStatus({ reviewStatus: p.reviewStatus, campaign: p.campaignStatus ? { status: p.campaignStatus } : null });
        return <StatusBadge tone={s.tone}>{s.label}</StatusBadge>;
      },
    },
    { key: "funded", header: "Raised", cell: (p) => (p.campaignStatus ? <Funded pool={p.poolCents} cap={p.targetCapCents} /> : "—") },
    { key: "ends", header: "Closes", cell: (p) => (p.endsAt ? <LocalTime iso={p.endsAt} /> : "—"), hideOnPhone: true },
  ];
  return (
    <Panel title="Products">
      <DataTable
        caption="Products"
        columns={columns}
        rows={rows}
        rowKey={(p) => p.id}
        href={(p) => `/products/${encodeURIComponent(p.id)}`}
        empty={<EmptyState icon="layers" title="No products yet">Create a product from Products. It shows here with its campaign.</EmptyState>}
      />
    </Panel>
  );
}
