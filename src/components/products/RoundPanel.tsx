import { Facts, LocalTime, Notice, Panel, StatusBadge } from "@/components/ui";
import { formatPercent, roundPhases, slotLabel, xRange, type PhaseState } from "@/lib/products/round";
import { cn } from "@/lib/utils/cn";
import { formatCents } from "@/lib/utils/format";
import type { ProductAdmin } from "@/types/products";
import { RoundMoneyActions } from "./RoundMoneyActions";

const STATE: Record<PhaseState, { label: string; tone: "success" | "live" | "neutral"; dot: string }> = {
  done: { label: "Done", tone: "success", dot: "bg-green-500" },
  now: { label: "Now", tone: "live", dot: "bg-navy-900 ring-4 ring-navy-100" },
  next: { label: "Next", tone: "neutral", dot: "bg-mist-300" },
};

/**
 * A funding round on the Campaign tab (03, "Funding rounds"; 09, "Round
 * money"): its steps, its money, and, for an admin, recording money sent to
 * the company and paid back. The company sees the same, without the buttons.
 */
export function RoundPanel({ product: p, now, admin }: { product: ProductAdmin; now: number; admin: boolean }) {
  const r = p.round;
  if (!r) return null;
  const m = r.money;
  const low = r.plan === "low_risk";
  const phases = roundPhases(p, now);

  return (
    <>
      <Panel title={low ? "Funding round, Low risk" : "Funding round, High risk"} actions={<StatusBadge tone="neutral">{low ? `Investors see ${r.returnMinPercent ?? "—"}% to ${r.returnMaxPercent ?? "—"}%` : `${r.slotHours.length} slots`}</StatusBadge>}>
        <ol className="flex flex-col gap-0">
          {phases.map((ph, i) => (
            <li key={ph.key} className="relative flex gap-4 pb-5 last:pb-0">
              {i < phases.length - 1 && <span className="absolute top-4 left-[7px] h-full w-0.5 bg-mist-200" aria-hidden="true" />}
              <span className={cn("relative mt-1 size-4 shrink-0 rounded-full", STATE[ph.state].dot)} aria-hidden="true" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-ink-900">{ph.label}</span>
                  <StatusBadge tone={STATE[ph.state].tone}>{STATE[ph.state].label}</StatusBadge>
                  {(ph.from || ph.to) && (
                    <span className="text-sm text-ink-500">
                      {ph.from && <LocalTime iso={ph.from} />}
                      {ph.from && ph.to && " → "}
                      {ph.to && <LocalTime iso={ph.to} />}
                    </span>
                  )}
                </div>
                <p className="text-sm text-ink-500">{ph.note}</p>
              </div>
            </li>
          ))}
        </ol>
      </Panel>

      <Panel title="Round terms">
        <Facts
          items={[
            { label: "Company's own money", value: r.ownContributionCents === null ? "Not given" : <span className="tabular">{formatCents(r.ownContributionCents)}</span> },
            ...(low
              ? [
                  { label: "Range investors see", value: `${r.returnMinPercent ?? "—"}% to ${r.returnMaxPercent ?? "—"}%` },
                  { label: "Real return (hidden until payout)", value: `${r.fixedReturnPercent ?? "—"}% on what each investor puts in` },
                  { label: "Work ends", value: r.workEndsAt ? <LocalTime iso={r.workEndsAt} /> : "—" },
                  { label: "Payout day", value: r.payoutAt ? <LocalTime iso={r.payoutAt} /> : "—" },
                ]
              : [
                  {
                    label: "Slots (results hidden from investors)",
                    value: (
                      <span className="flex flex-wrap gap-2">
                        {r.slotHours.map((h) => {
                          const rate = r.slotRates.find((s) => s.slotHours === h);
                          const term = r.slotTerms.find((s) => s.slotHours === h);
                          return (
                            <StatusBadge key={h} tone={rate && rate.percent < 0 ? "danger" : "neutral"}>
                              {`${slotLabel(h)}: ${term ? `${xRange(term.minX, term.maxX)} shown, ` : ""}${rate ? formatPercent(rate.percent) : "not set"}`}
                            </StatusBadge>
                          );
                        })}
                      </span>
                    ),
                  },
                  {
                    label: "Reasons (shown to investors at payout)",
                    value: (
                      <ul className="flex flex-col gap-1">
                        {r.slotTerms.map((t) => (
                          <li key={t.slotHours}>
                            <span className="font-medium">{slotLabel(t.slotHours)}:</span> {t.reason || "No reason given"}
                          </li>
                        ))}
                      </ul>
                    ),
                  },
                ]),
          ]}
        />
      </Panel>

      {m && (
        <Panel title="Round money">
          {m.debtCents > 0 && (
            <div className="mb-4">
              <Notice tone="caution">
                The reserve fund paid {formatCents(m.reserveCents)} for this round. The company still owes the admin {formatCents(m.debtCents)}. It can still open new rounds; admins see this when approving.
              </Notice>
            </div>
          )}
          {m.shortCents > 0 && m.runningCents > 0 && (
            <div className="mb-4">
              <Notice tone="info">
                To pay everyone, the company still needs to pay {formatCents(m.shortCents)} into the round. Whatever is missing on the day comes from the reserve fund.
              </Notice>
            </div>
          )}
          <Facts
            items={[
              { label: "Raised", value: <span className="tabular">{formatCents(m.raisedCents)}</span> },
              { label: "Admin paid the company (Pay)", value: <span className="tabular">{m.releasedCents ? formatCents(m.releasedCents) : "Not yet"}</span> },
              { label: "Company gave the admin (Add dollars)", value: <span className="tabular">{formatCents(m.repaidCents)}</span> },
              { label: "Investors still to be paid", value: <span className="tabular">{formatCents(m.owedCents)}</span> },
              { label: "Held for this round now", value: <span className="tabular">{formatCents(m.cashCents)}</span> },
              {
                label: "Still to pay in",
                value: <span className={cn("tabular", m.shortCents > 0 && "font-semibold text-danger-700")}>{formatCents(m.shortCents)}</span>,
              },
              { label: "Covered by the reserve fund", value: <span className="tabular">{formatCents(m.reserveCents)}</span> },
            ]}
          />
          {admin && (
            <div className="mt-5">
              <RoundMoneyActions productId={p.id} companyName={p.company.name} low={low} now={now} />
            </div>
          )}
        </Panel>
      )}
    </>
  );
}
