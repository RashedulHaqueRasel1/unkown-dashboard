"use client";

import { Attention, Waiting } from "@/components/dashboard/Overview";
import { ExpenseDialog } from "@/components/overview/ExpenseDialog";
import { FlowChart } from "@/components/overview/FlowChart";
import { CashIn, CashOut, Companies, CostsIncome, Feed, Investments, Investors } from "@/components/overview/Panels";
import { Change, Clock, Kpi, LiveBadge, LiveCount, LiveMoney, RangeChips, Section } from "@/components/overview/Parts";
import { CountdownCards, GroupLabel, MoneyCards, PayoutCards } from "@/components/overview/TopCards";
import { Button, ErrorState, Icon, Notice } from "@/components/ui";
import { useExpense } from "@/hooks/overview/useExpense";
import { useLiveOverview } from "@/hooks/overview/useLiveOverview";
import { OVERVIEW_RANGES, RANGE_LABELS, comparePhrase, rangePhrase } from "@/lib/overview/range";
import { cn } from "@/lib/utils/cn";
import { formatCents, formatNumber } from "@/lib/utils/format";
import type { Overview, OverviewRange } from "@/types/overview";

/**
 * The admin's live Overview: one screen with every figure that matters, kept
 * live by the staff stream. The things checked first sit on top as cards
 * (money right now, coming payouts, countdowns); the period's figures follow
 * the filter, which stays in view while scrolling.
 */
export function LiveOverview({ initial, initialRange, start, canRecordExpense }: { initial: Overview | null; initialRange: OverviewRange; start: number; canRecordExpense: boolean }) {
  const live = useLiveOverview(initial, initialRange, start);
  const expense = useExpense(start);
  const data = live.data;
  const period = rangePhrase(live.range);
  const against = comparePhrase(live.range);

  return (
    <div className="flex flex-col gap-8">
      {/* Live state, clock and the filter. Stays under the top bar while scrolling. */}
      <div className="sticky top-16 z-20 -mx-4 border-b border-mist-200 bg-canvas/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <LiveBadge mode={live.mode} updatedAt={live.updatedAt} start={start} />
            <Clock start={start} />
          </div>
          {canRecordExpense && (
            <Button tone="primary" onClick={expense.form.open} className="min-h-10">
              <Icon name="plus" className="size-4" /> Add expense
            </Button>
          )}
        </div>
        <div className="mt-3">
          <RangeChips ranges={OVERVIEW_RANGES} value={live.range} onChange={live.setRange} busy={live.switching} />
        </div>
      </div>

      {expense.notice && <Notice tone="success">{expense.notice}</Notice>}
      {data && live.error && <Notice tone="caution">The latest figures didn&apos;t load: {live.error}. Showing the last ones.</Notice>}

      {!data ? (
        live.error ? (
          <ErrorState title="The overview didn't load" message={live.error} action={<Button onClick={live.reload}>Try again</Button>} />
        ) : (
          <p className="text-sm text-ink-500">Loading the overview…</p>
        )
      ) : (
        <>
          <MoneyCards data={data} />
          {/* What happened in the chosen period */}
          <section className={cn("flex flex-col gap-4 transition-opacity", live.switching && "opacity-60")} aria-label="This period" aria-busy={live.switching}>
            <GroupLabel
              title={live.range === "all" ? "All time" : `This period · ${RANGE_LABELS[live.range]}`}
              note={against ? `Changes are ${against}.` : "Everything since the first investor signed up."}
            />
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
              <Kpi
                label="Invested"
                icon="briefcase"
                value={<LiveMoney cents={data.period.invested.cents} />}
                change={<Change percent={data.period.changes.invested} against={against} />}
                foot={`${formatNumber(data.period.invested.count)} investments ${period}`}
              />
              <Kpi
                label="Cash in"
                icon="arrowDown"
                tone="green"
                value={<LiveMoney cents={data.period.deposits.cents} />}
                change={<Change percent={data.period.changes.deposits} against={against} />}
                foot={`${formatNumber(data.period.deposits.count)} deposits · ${formatCents(data.cashIn.pendingCents)} confirming`}
              />
              <Kpi
                label="Cash out"
                icon="wallet"
                tone="caution"
                value={<LiveMoney cents={data.period.withdrawals.cents} />}
                change={<Change percent={data.period.changes.withdrawals} against={against} invert />}
                foot={`${formatNumber(data.period.withdrawals.count)} sent · ${formatNumber(data.cashOut.waitingReview.count)} waiting`}
              />
              <Kpi
                label="Paid to investors"
                icon="coins"
                tone="green"
                value={<LiveMoney cents={data.period.payouts.cents} />}
                change={<Change percent={data.period.changes.payouts} against={against} invert />}
                foot={`${formatNumber(data.period.payouts.count)} payouts ${period}`}
              />
              <Kpi label="Investors" icon="users" value={<LiveCount value={data.totals.investors} />} foot={`${formatNumber(data.period.investors)} invested · ${formatNumber(data.period.newInvestors)} new ${period}`} />
              <Kpi
                label="Net cash flow"
                icon="scale"
                tone={data.period.netFlowCents >= 0 ? "green" : "danger"}
                value={<LiveMoney cents={data.period.netFlowCents} className={data.period.netFlowCents < 0 ? "text-danger-700" : undefined} />}
                foot={`Cash in minus cash out ${period}`}
              />
              <Kpi
                label="Result"
                icon="chart"
                tone={data.period.profitCents >= 0 ? "green" : "danger"}
                value={<LiveMoney cents={data.period.profitCents} className={data.period.profitCents < 0 ? "text-danger-700" : undefined} />}
                foot={`${formatCents(data.period.revenueCents)} withdrawal fees − ${formatCents(data.period.costs.totalCents)} costs, ${period}`}
              />
              <Kpi label="Companies" icon="building" value={<LiveCount value={data.totals.companies} />} foot={`${formatNumber(data.totals.rounds.live)} rounds taking money · ${formatNumber(data.totals.rounds.comingSoon)} coming soon`} />
            </div>
          </section>

          <PayoutCards data={data} />
          <CountdownCards data={data} start={start} />

          {/* The rest of the period: chart, costs, cash in and out, people */}
          <section className={cn("flex flex-col gap-4 transition-opacity", live.switching && "opacity-60")} aria-label="Period details" aria-busy={live.switching}>
            <GroupLabel title="Details for this period" note={`Charts and breakdowns ${period}.`} />
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
              <Section className="xl:col-span-2" title="Money flow" note={`Invested, cash in, cash out and payouts ${period}. Point at the chart for each moment.`}>
                <FlowChart series={data.series} stepMs={data.window.stepMs} dim={live.switching} />
              </Section>
              <CostsIncome
                data={data}
                period={period}
                action={
                  canRecordExpense ? (
                    <Button tone="secondary" onClick={expense.form.open} className="min-h-9">
                      <Icon name="plus" className="size-4" /> Expense
                    </Button>
                  ) : undefined
                }
              />
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
              <CashIn data={data} period={period} />
              <CashOut data={data} period={period} />
              <Feed items={data.feed} start={start} />
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <Investors data={data} period={period} />
              <Investments data={data} period={period} />
            </div>
          </section>

          <section className="flex flex-col gap-4" aria-label="Companies and work waiting">
            <GroupLabel title="Companies and work waiting" note="Open a company for its full account." />
            <Companies data={data} />
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <Waiting data={data.alerts} />
              <Attention data={data.alerts} now={Date.parse(data.generatedAt)} />
            </div>
          </section>
        </>
      )}

      {canRecordExpense && <ExpenseDialog form={expense.form} />}
    </div>
  );
}
