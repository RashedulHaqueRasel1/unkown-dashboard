"use client";

import { RoundMoneyActions } from "@/components/products/RoundMoneyActions";
import { useCashRound } from "@/hooks/treasury/useCashRound";
import { Field, Select } from "@/components/ui";
import type { RoundFunding } from "@/types/treasury";

/**
 * Pay and Add dollars on a company's page (09, "Round money"): cash between
 * the admin and the company, recorded against one round. No crypto fields.
 */
export function CompanyCashActions({ companyName, rounds, now }: { companyName: string; rounds: RoundFunding[]; now: number }) {
  const { round, choose } = useCashRound(rounds);
  if (!round) return <p className="text-sm text-ink-500">Pay and Add dollars open once this company has an approved round.</p>;
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-mist-200 p-4">
      <Field id="cash-round" label="For which round">
        <Select id="cash-round" value={round.productId} onChange={(e) => choose(e.target.value)}>
          {rounds.map((r) => (
            <option key={r.productId} value={r.productId}>
              {`${r.name}, round ${r.round} (${r.plan === "low_risk" ? "Low risk" : "High risk"})`}
            </option>
          ))}
        </Select>
      </Field>
      <RoundMoneyActions key={round.productId} productId={round.productId} companyName={companyName} low={round.plan === "low_risk"} now={now} />
    </div>
  );
}
