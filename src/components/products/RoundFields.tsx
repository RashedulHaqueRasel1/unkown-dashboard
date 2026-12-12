"use client";

import type { ReactNode } from "react";
import type { useProductForm } from "@/hooks/products/useProductForm";
import { exampleLine, formatPercent, ROUND_PLANS, ROUND_SLOTS, slotLabel, slotRateHint, X_MAX, xRange } from "@/lib/products/round";
import { formatCents } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { DateTimeInput, Field, Notice, TextInput, errorProps } from "@/components/ui";

type Form = ReturnType<typeof useProductForm>;

/** A choice drawn as a card: the whole card is the radio's label. */
function ChoiceCard({ name, checked, onChange, label, hint, disabled }: { name: string; checked: boolean; onChange: () => void; label: string; hint: string; disabled?: boolean }) {
  return (
    <label
      className={cn(
        "flex min-h-11 flex-1 cursor-pointer items-start gap-3 rounded-xl border p-4 text-sm transition-colors",
        checked ? "border-green-500 bg-green-50/60 ring-1 ring-green-500" : "border-mist-200 hover:border-ink-400",
        disabled && "cursor-not-allowed opacity-70",
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} disabled={disabled} className="mt-0.5 size-4 shrink-0 accent-navy-900" />
      <span>
        <span className="block font-semibold text-ink-900">{label}</span>
        <span className="mt-1 block text-xs leading-relaxed text-ink-500">{hint}</span>
      </span>
    </label>
  );
}

function Comment({ error, comment }: { error?: string; comment?: string }) {
  if (!error && !comment) return null;
  return <p className={cn("mt-1 text-[13px] font-medium", error ? "text-danger-700" : "text-caution-700")}>{error ?? `Admin: ${comment}`}</p>;
}

/**
 * A funding round's terms: its one plan, then a Low risk round's own money,
 * fixed return and dates, or a High risk round's slots and their hidden
 * results. A live round's slot results change at once, for new investments only.
 */
export function RoundFields({ form, comments, live }: { form: Form; comments: Record<string, string>; live: boolean }) {
  const v = form.values;
  const plan = v.plans[0] ?? null;
  const err = form.fieldErrors;
  const money = (id: string, key: "ownContribution" | "fixedReturn" | "returnMin" | "returnMax", path: string, extra: { label: string; hint: ReactNode }) => (
    <Field id={id} label={extra.label} error={err[path]} hint={comments[path] ? <span className="font-medium text-caution-700">Admin: {comments[path]}</span> : extra.hint}>
      <TextInput id={id} value={v[key]} inputMode="decimal" className="tabular" onChange={(e) => form.set(key)(e.target.value)} {...errorProps(id, err[path])} />
    </Field>
  );
  const date = (id: string, key: "workEndsAt" | "payoutAt", path: string, label: string, hint: string) => (
    <Field id={id} label={label} error={err[path]} hint={comments[path] ? <span className="font-medium text-caution-700">Admin: {comments[path]}</span> : hint}>
      <DateTimeInput id={id} value={v[key]} onChange={form.set(key)} {...errorProps(id, err[path])} />
    </Field>
  );

  return (
    <div className="flex flex-col gap-5">
      <fieldset>
        <legend className="text-[13px] font-medium text-ink-900">Plan</legend>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          {ROUND_PLANS.map((p) => (
            <ChoiceCard key={p.value} name="round-plan" checked={plan === p.value} onChange={() => form.setRoundPlan(p.value)} label={p.label} hint={p.hint} disabled={live} />
          ))}
        </div>
        <Comment error={err.plans} comment={comments.plans} />
      </fieldset>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {money("round-own", "ownContribution", "round.ownContributionCents", {
          label: "Your own money in the project (optional)",
          hint: "In US dollars. Investors see it next to the target, so they know you share the risk.",
        })}
        {plan === "low_risk" &&
          money("round-fixed", "fixedReturn", "round.fixedReturnPercent", {
            label: "Real return (hidden)",
            hint: "Percent everyone is paid on the payout day. Investors don't see it until then; it must be inside the range below.",
          })}
      </div>

      {plan === "low_risk" && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {money("round-range-min", "returnMin", "round.returnMinPercent", {
            label: "Range investors see, lowest %",
            hint: "Like 7. Investors see \"7% to 10%\" and guess from that.",
          })}
          {money("round-range-max", "returnMax", "round.returnMaxPercent", {
            label: "Range investors see, highest %",
            hint: "Like 10.",
          })}
        </div>
      )}

      {plan === "low_risk" && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {date("round-work", "workEndsAt", "round.workEndsAt", "Work ends", "After funding closes. The money is with you until then.")}
          {date("round-payout", "payoutAt", "round.payoutAt", "Payout day", "Everyone is paid then. Pay the money back before it.")}
        </div>
      )}

      {plan === "high_risk" && (
        <fieldset>
          <legend className="text-[13px] font-medium text-ink-900">Slots and their results</legend>
          <p className="mt-1 text-xs text-ink-500">
            Open the slots investors can pick. For each, set the range investors see (in x: 0x loses it all, 1x gets the money back, 4x turns $100 into $400), the hidden result (+5 for a 5% profit,
            -20 for a 20% loss, -100 to lose it all, inside the range), and why it came out that way. Investors see the result and the reason when their slot ends.
            {live ? " A change applies to new investments only; ones already made keep the result they started with." : ""}
          </p>
          <ul className="mt-3 divide-y divide-mist-200 rounded-xl border border-mist-200">
            {ROUND_SLOTS.map((h) => {
              const open = v.slotHours.includes(h);
              const id = `round-rate-${h}`;
              return (
                <li key={h} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
                  <label className="flex min-h-11 min-w-32 cursor-pointer items-center gap-3 text-sm">
                    <input type="checkbox" checked={open} onChange={() => form.toggleSlot(h)} disabled={live} className="size-5 accent-navy-900" />
                    <span className="font-medium text-ink-900">{slotLabel(h)}</span>
                  </label>
                  {open && (
                    <span className="flex flex-wrap items-center gap-2">
                      <label htmlFor={`${id}-min`} className="text-xs text-ink-500">
                        Range
                      </label>
                      <TextInput id={`${id}-min`} value={v.slotMinX[String(h)] ?? ""} onChange={(e) => form.setSlotTerm(h, "slotMinX", e.target.value)} inputMode="decimal" placeholder="0" className="tabular w-20" aria-label={`${slotLabel(h)} range, lowest x`} />
                      <span className="text-sm text-ink-500">x to</span>
                      <TextInput id={`${id}-max`} value={v.slotMaxX[String(h)] ?? ""} onChange={(e) => form.setSlotTerm(h, "slotMaxX", e.target.value)} inputMode="decimal" placeholder="4" className="tabular w-20" aria-label={`${slotLabel(h)} range, highest x, up to ${X_MAX}x`} />
                      <span className="text-sm text-ink-500">x</span>
                      <label htmlFor={id} className="ml-2 text-xs text-ink-500">
                        Result (hidden)
                      </label>
                      <TextInput
                        id={id}
                        value={v.slotRates[String(h)] ?? ""}
                        onChange={(e) => form.setSlotRate(h, e.target.value)}
                        inputMode="decimal"
                        placeholder="5"
                        className="tabular w-24"
                        aria-describedby={`${id}-hint`}
                      />
                      <span className="text-sm text-ink-500">%</span>
                      <span id={`${id}-hint`} className="text-xs text-ink-500 tabular">
                        {slotRateHint(v.slotRates[String(h)] ?? "") ?? "-100 to 1000"}
                      </span>
                    </span>
                  )}
                  {open && (
                    <span className="w-full pb-2">
                      <label htmlFor={`${id}-reason`} className="text-xs text-ink-500">
                        Why this result (hidden, shown to investors at payout)
                      </label>
                      <TextInput
                        id={`${id}-reason`}
                        value={v.slotReasons[String(h)] ?? ""}
                        onChange={(e) => form.setSlotTerm(h, "slotReasons", e.target.value)}
                        placeholder="Prices fell at the market, so the slot lost 20%."
                        className="mt-1 w-full"
                      />
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
          <Comment
            error={err["round.slotHours"] ?? err["round.slotRates"] ?? err["round.slotTerms"]}
            comment={comments["round.slotHours"] ?? comments["round.slotRates"] ?? comments["round.slotTerms"]}
          />
        </fieldset>
      )}
    </div>
  );
}

/** The round's sums beside the form, so the company sees what it is promising. */
export function RoundPreview({ form }: { form: Form }) {
  const p = form.roundPreview;
  const plan = form.values.plans[0];
  if (!plan) return null;
  return (
    <Notice tone="info">
      <span className="font-semibold">What investors will see</span>
      <dl className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 text-sm">
        <dt>Your own money</dt>
        <dd className="text-right tabular">{p.ownCents === null ? "—" : formatCents(p.ownCents)}</dd>
        <dt>Raising from investors</dt>
        <dd className="text-right tabular">{p.targetCents === null ? "—" : formatCents(p.targetCents)}</dd>
        <dt className="font-semibold">Project total</dt>
        <dd className="text-right font-semibold tabular">{p.totalCents === null ? "—" : formatCents(p.totalCents)}</dd>
        {plan === "low_risk" && (
          <>
            <dt>If the target is met, you pay back</dt>
            <dd className="text-right tabular">{p.repayCents === null ? "—" : formatCents(p.repayCents)}</dd>
            <dt>Investors see</dt>
            <dd className="text-right tabular">{p.rangeCents === null ? "—" : `${p.rangeCents.lo}% to ${p.rangeCents.hi}%`}</dd>
            <dt>Each investor, really (hidden)</dt>
            <dd className="text-right tabular">{p.exampleCents === null ? "—" : exampleLine(p.exampleCents)}</dd>
          </>
        )}
        {plan === "high_risk" &&
          p.slots.map((s) => (
            <div key={s.slotHours} className="contents">
              <dt>
                {slotLabel(s.slotHours)}: investors see {s.minX === null || s.maxX === null ? "—" : xRange(s.minX, s.maxX)}; result {formatPercent(s.percent)}, hidden
              </dt>
              <dd className="text-right tabular">{exampleLine(s.exampleCents)}</dd>
            </div>
          ))}
      </dl>
      {plan === "low_risk" && <p className="mt-2 text-xs">If less is raised, the work goes ahead with what was raised, and the return is paid on that.</p>}
    </Notice>
  );
}
