import { formatCents, formatNumber } from "@/lib/utils/format";
import type { SettlementPreview } from "@/types/sales";

const n = (count: number, one: string, many: string) => `${formatNumber(count)} ${count === 1 ? one : many}`;

/**
 * What a correction, candle edit or recalculation would do to paid-out
 * investments (04, "SettlementPreview"), in numbers: who gets the
 * difference, what is taken back from Available, and what the platform
 * bears. Nothing is ever owed (F8a).
 */
export function SettlementSummary({ preview }: { preview: SettlementPreview }) {
  const { underpaid, overpaid } = preview;
  if (preview.investmentsAffected === 0 && preview.candlesChanged === 0 && preview.runningInvestmentsAffected === 0) {
    return <p className="rounded-xl border border-ink-900/10 bg-sand-50 px-4 py-3 text-sm">No payouts change. Only the chart and the sales record do.</p>;
  }
  return (
    <div className="rounded-xl border border-ink-900/10 bg-sand-50 px-4 py-3 text-sm">
      <p className="font-medium text-ink-900">What happens</p>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        {preview.candlesChanged > 0 && <li>{n(preview.candlesChanged, "candle changes", "candles change")} on the chart.</li>}
        <li>{n(preview.investmentsAffected, "paid-out investment is", "paid-out investments are")} worked out again.</li>
        {underpaid.count > 0 && (
          <li>
            {n(underpaid.count, "investor was", "investors were")} paid too little: they get <span className="tabular font-medium">{formatCents(underpaid.totalCents)}</span> in all.
          </li>
        )}
        {overpaid.count > 0 && (
          <li>
            {n(overpaid.count, "investor was", "investors were")} paid <span className="tabular font-medium">{formatCents(overpaid.totalCents)}</span> too much.{" "}
            <span className="tabular font-medium">{formatCents(overpaid.recoverableNowCents)}</span> is taken back from what they have available now.
          </li>
        )}
        {overpaid.notRecoverableCents > 0 && (
          <li className="font-medium text-caution-700">
            {formatCents(overpaid.notRecoverableCents)} can&apos;t be taken back ({n(overpaid.investorsShortCount, "investor doesn't", "investors don't")} have it available). The platform bears it; nobody owes anything.
          </li>
        )}
        {preview.runningInvestmentsAffected > 0 && <li>{n(preview.runningInvestmentsAffected, "running investment starts", "running investments start")} from a different unit value.</li>}
      </ul>
    </div>
  );
}
