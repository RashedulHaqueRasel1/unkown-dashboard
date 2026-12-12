"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useNow } from "@/hooks/overview/useTicker";
import { LiveCount, LiveMoney, Meter, Rows, Section } from "@/components/overview/Parts";
import { Donut } from "@/components/overview/FlowChart";
import { Icon, StatusBadge, type IconName } from "@/components/ui";
import { categoryLabel } from "@/lib/overview/expense";
import { ago, durationText } from "@/lib/overview/format";
import { cn } from "@/lib/utils/cn";
import { formatCents, formatNumber } from "@/lib/utils/format";
import type { FeedItem, Overview } from "@/types/overview";

/** The Overview's panels. Each takes the whole answer and shows its part; figures count up as they change. */

type P = { data: Overview };

/* ------------------------------- costs vs income ----------------------------- */

const COST_PARTS = [
  { key: "lowRiskProtectionCents", label: "Low risk protection", color: "var(--color-navy-700)" },
  { key: "notRecoveredCents", label: "Losses not recovered", color: "var(--color-danger-700)" },
  { key: "underpaidSettlementsCents", label: "Underpaid settlements", color: "var(--color-caution-700)" },
  { key: "reserveCoveredCompaniesCents", label: "Reserve covered companies", color: "var(--color-navy-300)" },
  { key: "expensesCents", label: "Expenses", color: "var(--color-green-600)" },
] as const;

/** What the platform earned and spent in the period, and the result. */
export function CostsIncome({ data, period, action }: P & { period: string; action?: ReactNode }) {
  const p = data.period;
  return (
    <Section title="Income and costs" note={`Fees earned and money spent, ${period}.`} actions={action}>
      <div className="grid grid-cols-3 gap-3 rounded-xl bg-mist-50 p-3 text-center">
        <div>
          <p className="label-caps text-ink-400">Income</p>
          <p className="mt-1 font-heading font-bold text-green-700">
            <LiveMoney cents={p.revenueCents} />
          </p>
        </div>
        <div>
          <p className="label-caps text-ink-400">Costs</p>
          <p className="mt-1 font-heading font-bold text-danger-700">
            <LiveMoney cents={p.costs.totalCents} />
          </p>
        </div>
        <div>
          <p className="label-caps text-ink-400">Result</p>
          <p className={cn("mt-1 font-heading font-bold", p.profitCents >= 0 ? "text-ink-900" : "text-danger-700")}>
            <LiveMoney cents={p.profitCents} />
          </p>
        </div>
      </div>
      <div className="mt-5">
        <Donut label="Costs by kind" total={formatCents(p.costs.totalCents)} parts={COST_PARTS.map((c) => ({ label: c.label, color: c.color, cents: p.costs[c.key] }))} />
      </div>
      {p.expensesByCategory.length > 0 && (
        <div className="mt-5 flex flex-col gap-3">
          <p className="label-caps text-ink-400">Expenses by category</p>
          {p.expensesByCategory.map((e) => (
            <Meter key={e.category} label={`${categoryLabel(e.category)} · ${e.count}`} value={e.cents} max={p.costs.expensesCents} right={formatCents(e.cents)} tone="navy" />
          ))}
        </div>
      )}
    </Section>
  );
}

/* -------------------------------- cash in / out ------------------------------ */

/** Deposits: done in the period, still confirming now, stuck, failed, and by coin. */
export function CashIn({ data, period }: P & { period: string }) {
  const p = data.period;
  const c = data.cashIn;
  const top = Math.max(1, ...p.depositsByCoin.map((x) => x.cents));
  return (
    <Section title="Cash in" note={`Deposits ${period}.`} actions={<Link href="/deposits" className="text-sm font-semibold text-green-700 hover:underline">Deposits</Link>}>
      <Rows
        items={[
          { label: "Deposited", hint: `${formatNumber(p.deposits.count)} payment${p.deposits.count === 1 ? "" : "s"}`, value: <LiveMoney cents={p.deposits.cents} className="text-green-700" /> },
          { label: "Confirming right now", hint: `${formatNumber(c.pendingCount)} on the blockchain`, value: <LiveMoney cents={c.pendingCents} /> },
          { label: "Confirming over 1 hour", value: <span className={c.stuckOver1h ? "text-caution-700" : undefined}><LiveCount value={c.stuckOver1h} /></span> },
          { label: "Failed or reversed", value: <LiveCount value={p.depositsFailed} /> },
          { label: "First-time depositors", value: <LiveCount value={p.firstTimeDepositors} /> },
        ]}
      />
      {p.depositsByCoin.length > 0 && (
        <div className="mt-4 flex flex-col gap-3">
          <p className="label-caps text-ink-400">By coin</p>
          {p.depositsByCoin.map((x) => (
            <Meter key={`${x.asset}-${x.network}`} label={`${x.asset}${x.network ? ` · ${x.network}` : ""}`} value={x.cents} max={top} right={formatCents(x.cents)} />
          ))}
        </div>
      )}
    </Section>
  );
}

/** Withdrawals: sent in the period, waiting now, rejected, and how fast admins approve. */
export function CashOut({ data, period }: P & { period: string }) {
  const p = data.period;
  const w = data.cashOut;
  const waiting = w.waitingReview.cents + w.onHold.cents + w.approvedToSend.cents;
  return (
    <Section title="Cash out" note={`Withdrawals ${period}.`} actions={<Link href="/withdrawals" className="text-sm font-semibold text-green-700 hover:underline">Withdrawals</Link>}>
      <Rows
        items={[
          { label: "Sent to investors", hint: `${formatNumber(p.withdrawals.count)} withdrawal${p.withdrawals.count === 1 ? "" : "s"}`, value: <LiveMoney cents={p.withdrawals.cents} className="text-caution-700" /> },
          { label: "Waiting for review now", hint: `${formatNumber(w.waitingReview.count)} request${w.waitingReview.count === 1 ? "" : "s"}`, value: <LiveMoney cents={w.waitingReview.cents} /> },
          { label: "On hold", hint: `${formatNumber(w.onHold.count)}`, value: <LiveMoney cents={w.onHold.cents} /> },
          { label: "Approved, being sent", hint: `${formatNumber(w.approvedToSend.count)}`, value: <LiveMoney cents={w.approvedToSend.cents} /> },
          { label: "Rejected · failed", value: <span className="tabular">{formatNumber(p.withdrawalsRejected)} · {formatNumber(p.withdrawalsFailed)}</span> },
          { label: "Average time to approve", value: durationText(p.averageApprovalMs) },
        ]}
      />
      <div className="mt-4">
        <Meter label="Waiting to go out, of what investors hold" value={waiting} max={Math.max(waiting, data.money.investorWalletsCents)} right={formatCents(waiting)} tone="caution" />
      </div>
    </Section>
  );
}

/* --------------------------------- investors -------------------------------- */

export function Investors({ data, period }: P & { period: string }) {
  const t = data.totals;
  const p = data.period;
  const kyc = t.kyc;
  const all = Math.max(1, kyc.not_started + kyc.pending + kyc.approved + kyc.rejected);
  return (
    <Section title="Investors" note={`Who invested ${period}, and everyone signed up.`} actions={<Link href="/investors" className="text-sm font-semibold text-green-700 hover:underline">Investors</Link>}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Invested", value: p.investors },
          { label: "New sign-ups", value: p.newInvestors },
          { label: "First investment", value: p.firstTimeInvestors },
          { label: "With money in", value: t.activeInvestors },
        ].map((x) => (
          <div key={x.label} className="rounded-xl bg-mist-50 p-3">
            <p className="label-caps text-ink-400">{x.label}</p>
            <p className="mt-1 font-heading text-xl font-bold text-ink-900">
              <LiveCount value={x.value} />
            </p>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-col gap-3">
        <p className="label-caps text-ink-400">Identity checks</p>
        <Meter label="Approved" value={kyc.approved} max={all} right={formatNumber(kyc.approved)} />
        <Meter label="Waiting for review" value={kyc.pending} max={all} right={formatNumber(kyc.pending)} tone="caution" />
        <Meter label="Not started" value={kyc.not_started} max={all} right={formatNumber(kyc.not_started)} tone="navy" />
        <Meter label="Rejected" value={kyc.rejected} max={all} right={formatNumber(kyc.rejected)} tone="danger" />
      </div>
      <p className="mt-3 text-xs text-ink-500">
        {formatNumber(t.repeatInvestors)} invested more than once · {formatNumber(t.frozenInvestors)} on hold
      </p>
      {p.topInvestors.length > 0 && (
        <div className="mt-4">
          <p className="label-caps text-ink-400">Top investors {period}</p>
          <ol className="mt-2 divide-y divide-mist-200">
            {p.topInvestors.slice(0, 5).map((x, i) => (
              <li key={x.investorId}>
                <Link href={`/investors/${x.investorId}`} className="flex items-center justify-between gap-3 py-2 text-sm hover:text-green-700">
                  <span className="inline-flex min-w-0 items-center gap-3">
                    <span className="label-caps w-5 text-ink-400">{String(i + 1).padStart(2, "0")}</span>
                    <span className="truncate font-semibold">{x.username}</span>
                    <span className="text-xs text-ink-400">{x.count}×</span>
                  </span>
                  <span className="tabular font-semibold text-ink-900">{formatCents(x.cents)}</span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      )}
    </Section>
  );
}

/* -------------------------------- investments ------------------------------- */

const PLAN = { low_risk: "Low risk", high_risk: "High risk" } as const;

export function Investments({ data, period }: P & { period: string }) {
  const p = data.period;
  const r = data.totals.rounds;
  const planMax = Math.max(1, ...p.byPlan.map((x) => x.cents));
  const slotMax = Math.max(1, ...p.slots.map((x) => x.cents));
  return (
    <Section title="Investments and rounds" note={`Money invested ${period}.`}>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Coming soon", value: r.comingSoon },
          { label: "Taking money", value: r.live },
          { label: "Work in progress", value: r.inProgress },
          { label: "Finished", value: r.finished },
        ].map((x) => (
          <div key={x.label} className="rounded-xl bg-mist-50 p-3">
            <p className="label-caps text-ink-400">{x.label}</p>
            <p className="mt-1 font-heading text-xl font-bold text-ink-900">
              <LiveCount value={x.value} />
            </p>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-col gap-3">
        {p.byPlan.map((x) => (
          <Meter key={x.plan} label={`${PLAN[x.plan]} · ${x.count}`} value={x.cents} max={planMax} right={formatCents(x.cents)} tone={x.plan === "low_risk" ? "green" : "navy"} />
        ))}
      </div>
      {p.slots.length > 0 && (
        <div className="mt-4 flex flex-col gap-3">
          <p className="label-caps text-ink-400">High risk slots</p>
          {p.slots.map((s) => (
            <Meter key={s.slotHours} label={`${s.slotHours}h slot · ${s.count}`} value={s.cents} max={slotMax} right={formatCents(s.cents)} tone="navy" />
          ))}
        </div>
      )}
      <Rows
        items={[
          { label: "Average investment", value: <LiveMoney cents={p.averageInvestmentCents} /> },
          { label: "Cancelled", value: <LiveCount value={p.cancelled} /> },
          { label: "Profit paid to investors", value: <LiveMoney cents={p.investorProfitCents} className="text-green-700" /> },
          { label: "Losses investors took", value: <LiveMoney cents={p.investorLossCents} className={p.investorLossCents ? "text-danger-700" : undefined} /> },
        ]}
      />
    </Section>
  );
}

/* ---------------------------------- companies ------------------------------- */

/** Each company's account with the admin; a row opens the company's full record. */
export function Companies({ data }: P) {
  const rows = data.companies;
  const behind = new Set(data.companiesBehind.map((c) => c.companyId));
  const t = data.totals;
  return (
    <Section
      title="Companies"
      note={`${formatNumber(t.companies)} companies · ${formatNumber(t.activeCompanies)} active${t.suspendedCompanies ? ` · ${formatNumber(t.suspendedCompanies)} suspended` : ""}. Open one to see its full account.`}
      actions={<Link href="/companies" className="text-sm font-semibold text-green-700 hover:underline">All companies</Link>}
    >
      {rows.length ? (
        <div className="-mx-5 overflow-x-auto sm:-mx-6">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-mist-200 text-left">
                {["Company", "Raised", "Paid to company", "Paid back", "Balance", "Reserve debt", "Live rounds", ""].map((h, i) => (
                  <th key={h || i} className={cn("label-caps px-3 py-2 font-semibold text-ink-400 first:pl-5 last:pr-5 sm:first:pl-6 sm:last:pr-6", i > 0 && i < 7 && "text-right")}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-mist-200">
              {rows.map((c) => (
                <tr key={c.companyId} className="group relative transition-colors hover:bg-mist-50">
                  <td className="px-3 py-3 pl-5 sm:pl-6">
                    <Link href={`/companies/${c.companyId}`} data-shortcut="row" className="font-semibold text-ink-900 after:absolute after:inset-0 group-hover:text-green-700">
                      {c.name}
                    </Link>
                    {behind.has(c.companyId) && <StatusBadge tone="caution" className="ml-2">Behind</StatusBadge>}
                  </td>
                  <td className="px-3 py-3 text-right tabular"><LiveMoney cents={c.raisedCents} /></td>
                  <td className="px-3 py-3 text-right tabular"><LiveMoney cents={c.paidCents} /></td>
                  <td className="px-3 py-3 text-right tabular"><LiveMoney cents={c.receivedCents} /></td>
                  <td className="px-3 py-3 text-right tabular">
                    <span className={cn("font-semibold", c.balanceCents < 0 ? "text-caution-700" : c.balanceCents > 0 ? "text-navy-700" : "text-ink-500")}>
                      {c.balanceCents === 0 ? "Even" : c.balanceCents < 0 ? `Owes ${formatCents(-c.balanceCents)}` : `Due ${formatCents(c.balanceCents)}`}
                    </span>
                  </td>
                  <td className={cn("px-3 py-3 text-right tabular", c.debtCents ? "text-danger-700" : "text-ink-500")}>{formatCents(c.debtCents)}</td>
                  <td className="px-3 py-3 text-right tabular">
                    {c.liveRounds} <span className="text-ink-400">/ {c.rounds}</span>
                  </td>
                  <td className="px-3 py-3 pr-5 text-right sm:pr-6">
                    <Icon name="chevronRight" className="inline size-4 text-ink-400 group-hover:text-green-700" />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-mist-300 font-semibold">
                <td className="px-3 py-3 pl-5 sm:pl-6">Total</td>
                <td className="px-3 py-3 text-right tabular">{formatCents(rows.reduce((n, c) => n + c.raisedCents, 0))}</td>
                <td className="px-3 py-3 text-right tabular">{formatCents(rows.reduce((n, c) => n + c.paidCents, 0))}</td>
                <td className="px-3 py-3 text-right tabular">{formatCents(rows.reduce((n, c) => n + c.receivedCents, 0))}</td>
                <td className="px-3 py-3 text-right tabular">{formatCents(rows.reduce((n, c) => n + c.balanceCents, 0))}</td>
                <td className="px-3 py-3 text-right tabular">{formatCents(rows.reduce((n, c) => n + c.debtCents, 0))}</td>
                <td className="px-3 py-3 text-right tabular">{rows.reduce((n, c) => n + c.liveRounds, 0)}</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      ) : (
        <p className="text-sm text-ink-400">No company has an approved round yet.</p>
      )}
    </Section>
  );
}

/* ------------------------------------ feed ---------------------------------- */

const FEED: Record<string, { icon: IconName; tone: string }> = {
  invest: { icon: "briefcase", tone: "bg-navy-50 text-navy-800" },
  cancel: { icon: "x", tone: "bg-mist-100 text-ink-500" },
  payout: { icon: "coins", tone: "bg-green-50 text-green-700" },
  deposit: { icon: "arrowDown", tone: "bg-green-50 text-green-700" },
  deposit_pending: { icon: "clock", tone: "bg-mist-100 text-ink-500" },
  deposit_failed: { icon: "alert", tone: "bg-danger-50 text-danger-700" },
  withdrawal: { icon: "wallet", tone: "bg-caution-50 text-caution-700" },
  withdrawal_pending: { icon: "clock", tone: "bg-caution-50 text-caution-700" },
  withdrawal_failed: { icon: "alert", tone: "bg-danger-50 text-danger-700" },
  signup: { icon: "user", tone: "bg-navy-50 text-navy-800" },
  expense: { icon: "document", tone: "bg-danger-50 text-danger-700" },
};

/** The latest things that happened, newest first; new rows slide in. */
export function Feed({ items, start }: { items: FeedItem[]; start: number }) {
  const now = useNow(start, 5000);
  return (
    <Section title="Live activity" note="Newest first. New rows appear as they happen.">
      {items.length ? (
        <ol className="-my-1 flex max-h-[560px] flex-col overflow-y-auto pr-1">
          {items.map((f) => {
            const look = FEED[f.kind] ?? { icon: "vault" as IconName, tone: "bg-navy-50 text-navy-800" };
            return (
              <li key={f.id} className="animate-slide-in flex items-start gap-3 border-b border-mist-200 py-2.5 last:border-0">
                <span aria-hidden="true" className={cn("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg", look.tone)}>
                  <Icon name={look.icon} className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-ink-900">{f.title}</p>
                  <p className="truncate text-xs text-ink-400">
                    {ago(f.at, now)}
                    {f.detail && ` · ${f.detail}`}
                  </p>
                </div>
                {f.amountCents > 0 && <span className="shrink-0 tabular text-sm font-semibold text-ink-900">{formatCents(f.amountCents)}</span>}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-sm text-ink-400">Nothing has happened yet.</p>
      )}
    </Section>
  );
}
