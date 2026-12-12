import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { InvestmentActions } from "@/components/investments/InvestmentActions";
import { TestControls } from "@/components/investments/TestControls";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { DetailSkeleton } from "@/components/shell/Skeletons";
import { DataTable, ErrorState, Facts, LocalTime, Notice, Panel, StatusBadge, type Column } from "@/components/ui";
import { getInvestment } from "@/lib/api/investment-data";
import { STUCK_REASONS, eventLabel, investmentStatus, signedCents } from "@/lib/investments/labels";
import { can, showsTestControls } from "@/lib/permissions";
import { planLabel } from "@/lib/products/labels";
import { formatUnitValue, formulaLabel } from "@/lib/sales/formula";
import { formatCents, formatTime, humanize } from "@/lib/utils/format";
import type { StaffUser } from "@/types/auth";
import type { InvestmentDetail, PayoutSettlement } from "@/types/investments";
import type { FormulaType } from "@/types/sales";

export const metadata: Metadata = { title: "Investment" };

/**
 * One investment for the admin (flow F14, A98): the investor's timeline plus
 * the unit values, how the payout was worked out and every later correction.
 */
export default function InvestmentPage({ params }: PageProps<"/investments/[id]">) {
  return <SignedIn fallback={<DetailSkeleton tiles={false} />} area="admin" permission="investment.read">{({ user }) => <Investment user={user} params={params} />}</SignedIn>;
}

const money = (cents: number | null) => (cents === null ? "—" : <span className="tabular">{formatCents(cents)}</span>);
const unit = (value: number | null) => (value === null ? "—" : <span className="tabular">{formatUnitValue(value)}</span>);

async function Investment({ user, params }: { user: StaffUser; params: PageProps<"/investments/[id]">["params"] }) {
  const { id } = await params;
  const back = { href: "/investments", label: "Investments" };
  const res = await getInvestment(id);
  if (!res.ok && res.status === 404) notFound();
  if (!res.ok) {
    return (
      <ConsolePage>
        <PageHeader title="Investment" back={back} />
        <ErrorState title="This investment didn't load" message={res.error.message} />
      </ConsolePage>
    );
  }

  const inv = res.data;
  const status = investmentStatus(inv.status);
  const calc = inv.calculation;
  const actedFor = inv.createdBy?.onBehalfOf ? inv.createdBy : null;

  return (
    <ConsolePage>
      <PageHeader
        title={`${formatCents(inv.amountCents)} in ${inv.product.name}`}
        back={back}
        meta={
          <>
            <StatusBadge tone={inv.stuck ? "danger" : status.tone}>{inv.stuck ? "Stuck" : status.label}</StatusBadge>
            <span>{planLabel(inv.plan)}</span>
            <span className="tabular">{inv.id}</span>
            <Link href={`/investors/${encodeURIComponent(inv.investor.id)}/investments`} className="underline underline-offset-4 hover:text-ink-900">
              {inv.investor.name}
            </Link>
            <Link href={`/products/${encodeURIComponent(inv.productId)}?tab=sales${inv.companyId ? `&company=${encodeURIComponent(inv.companyId)}` : ""}`} className="underline underline-offset-4 hover:text-ink-900">
              {inv.product.companyName ? `${inv.product.name} · ${inv.product.companyName}` : inv.product.name}
            </Link>
          </>
        }
      />

      <div className="mt-6 flex flex-col gap-6">
        {inv.stuck && <StuckNotice investment={inv} />}
        {actedFor && (
          <Notice tone="info">
            Made by {actedFor.name} while acting as {actedFor.onBehalfOf?.name ?? "the investor"}.
          </Notice>
        )}
        <InvestmentActions investment={inv} allowed={{ payout: can(user, "payout.run"), cancel: can(user, "investment.cancel") }} />
        {showsTestControls(user) && (inv.status === "active" || inv.status === "calculating") && (
          <TestControls target={{ kind: "investment", id: inv.id }} state={{ running: inv.status === "active", calculating: inv.status === "calculating" }} />
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Panel title="Investment">
            <Facts
              items={[
                { label: "Amount in", value: money(inv.amountCents) },
                { label: "Plan", value: `${planLabel(inv.plan)}, ${inv.lockDays === 1 ? "24 hours" : `${inv.lockDays} days`}` },
                { label: "Started", value: <LocalTime iso={inv.createdAt} /> },
                { label: "Ends", value: <LocalTime iso={inv.maturesAt} /> },
                { label: "Investor could cancel until", value: inv.cancellableUntil ? <LocalTime iso={inv.cancellableUntil} /> : "—" },
                { label: "Auto-renew", value: inv.autoRenew ? "On" : "Off" },
                { label: "Transaction fee rate", value: inv.transactionFeePercent === null ? "—" : `${inv.transactionFeePercent}% of profit` },
                ...(inv.renewedFromId ? [{ label: "Renewed from", value: <InvestmentLink id={inv.renewedFromId} /> }] : []),
                ...(inv.renewedToId ? [{ label: "Renewed into", value: <InvestmentLink id={inv.renewedToId} /> }] : []),
              ]}
            />
          </Panel>

          {inv.result ? (
            <Panel title="Payout">
              <Facts
                items={[
                  { label: "Paid out", value: <LocalTime iso={inv.result.paidOutAt} /> },
                  { label: "Profit", value: <span className="tabular">{signedCents(inv.result.profitCents)}</span> },
                  { label: "Transaction fee", value: inv.result.transactionFeeCents ? <span className="tabular">{`−${formatCents(inv.result.transactionFeeCents)}`}</span> : money(0) },
                  { label: "Investor received", value: <span className="font-semibold tabular">{formatCents(inv.result.payoutCents)}</span> },
                ]}
              />
            </Panel>
          ) : (
            <Panel title="Value now">
              <Facts
                items={[
                  { label: "Unit value at start", value: unit(inv.startUnitValue) },
                  { label: "Unit value now", value: unit(inv.currentUnitValue) },
                  { label: "Worth now", value: money(inv.currentValueCents) },
                ]}
              />
            </Panel>
          )}
        </div>

        {calc && calc.payoutCents !== null && (
          <Panel title="How the payout was worked out">
            <Facts
              items={[
                { label: "Unit value at start", value: unit(calc.startUnitValue) },
                { label: "Unit value at end", value: unit(calc.endUnitValue) },
                { label: "Before profit rules", value: money(calc.grossCents) },
                { label: "Profit", value: calc.profitCents === null ? "—" : <span className="tabular">{signedCents(calc.profitCents)}</span> },
                { label: "Low risk protection", value: calc.lowRiskFloorApplied ? "Applied: the platform bore the loss" : "Not needed" },
                { label: "Transaction fee", value: money(calc.transactionFeeCents) },
                { label: "Paid", value: money(calc.payoutCents) },
                { label: "Formula", value: calc.formulaType ? formulaLabel(calc.formulaType as FormulaType) : "—" },
                {
                  label: "Sales periods used",
                  value: calc.periodsUsed ? `${calc.periodsUsed.count}, ${formatTime(calc.periodsUsed.from)} to ${formatTime(calc.periodsUsed.to)}` : "—",
                },
              ]}
            />
          </Panel>
        )}

        {calc && calc.settlements.length > 0 && <Settlements rows={calc.settlements} />}

        <Panel title="Timeline">
          {res.data.events.length ? (
            <ol className="flex flex-col gap-3 text-sm">
              {res.data.events.map((e, i) => (
                <li key={`${e.type}-${e.at}-${i}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-medium text-ink-900">{eventLabel(e.type)}</span>
                  <LocalTime iso={e.at} />
                  {e.actor && e.actor.kind !== "system" && <span className="text-ink-500">by {e.actor.onBehalfOf ? `${e.actor.name} for ${e.actor.onBehalfOf.name}` : e.actor.name}</span>}
                </li>
              ))}
              {inv.status === "active" && (
                <li className="flex flex-wrap items-baseline gap-x-3 text-ink-500">
                  <span>{inv.plan === "low_risk" ? "Unlocks" : "Returns"}</span>
                  <LocalTime iso={inv.maturesAt} />
                </li>
              )}
            </ol>
          ) : (
            <p className="text-sm text-ink-500">No events yet.</p>
          )}
        </Panel>
      </div>
    </ConsolePage>
  );
}

function InvestmentLink({ id }: { id: string }) {
  return (
    <Link href={`/investments/${encodeURIComponent(id)}`} className="underline underline-offset-4">
      {id}
    </Link>
  );
}

function StuckNotice({ investment: inv }: { investment: InvestmentDetail }) {
  const stuck = inv.stuck!;
  const reason = STUCK_REASONS[stuck.reason];
  return (
    <div role="alert" className="rounded-2xl border border-danger-700/30 bg-danger-50 px-4 py-3 text-sm text-danger-700">
      <p className="font-medium">
        Payout stuck since <LocalTime iso={stuck.since} />: {reason.label}.
      </p>
      <p className="mt-1">{reason.explain}</p>
      {stuck.missingPeriods.length > 0 && <p className="mt-1">Missing: {stuck.missingPeriods.map(formatTime).join(", ")}.</p>}
    </div>
  );
}

function Settlements({ rows }: { rows: PayoutSettlement[] }) {
  const columns: Column<PayoutSettlement>[] = [
    { key: "when", header: "When", cell: (s) => <LocalTime iso={s.at} /> },
    { key: "cause", header: "Cause", cell: (s) => humanize(s.cause) },
    { key: "old", header: "Was", cell: (s) => formatCents(s.oldPayoutCents), numeric: true },
    { key: "new", header: "Now", cell: (s) => formatCents(s.newPayoutCents), numeric: true },
    { key: "diff", header: "Difference", cell: (s) => signedCents(s.differenceCents), numeric: true },
    { key: "taken", header: "Taken back", cell: (s) => formatCents(s.takenCents), numeric: true, hideOnPhone: true },
    { key: "lost", header: "Not recovered", cell: (s) => formatCents(s.notRecoveredCents), numeric: true, hideOnPhone: true },
    { key: "by", header: "By", cell: (s) => s.by?.name ?? "System", hideOnPhone: true },
  ];
  return (
    <Panel title="Later corrections">
      <DataTable caption="Later corrections" columns={columns} rows={rows} rowKey={(s) => `${s.at}-${s.requestId ?? ""}`} empty={null} />
    </Panel>
  );
}
