"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { LiveMoney } from "@/components/overview/Parts";
import { Icon, type IconName } from "@/components/ui";
import { useNow } from "@/hooks/overview/useTicker";
import { EVENT_TEXT, upcomingEvents, type EventKind, type UpcomingEvent } from "@/lib/overview/events";
import { RESERVE_TEXT, ago, coverage, timeLeft } from "@/lib/overview/format";
import { cn } from "@/lib/utils/cn";
import { formatCents, formatNumber } from "@/lib/utils/format";
import type { ObligationWindow, Overview } from "@/types/overview";

/** The three things an admin checks first, as cards at the top: money now, coming payouts, and every countdown. */

type P = { data: Overview };

/* ------------------------------- section label ------------------------------ */

/** A heading between groups of cards: "MONEY RIGHT NOW — doesn't change with the filter". */
export function GroupLabel({ title, note, right }: { title: string; note?: string; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div className="flex min-w-0 items-baseline gap-3">
        <h2 className="font-heading text-[17px] font-bold text-ink-900">{title}</h2>
        {note && <p className="truncate text-xs text-ink-400">{note}</p>}
      </div>
      {right}
    </div>
  );
}

/* --------------------------------- money now -------------------------------- */

const STATE_STYLE = {
  ok: { ring: "text-green-400", chip: "bg-green-400/15 text-green-300 ring-green-400/30" },
  low: { ring: "text-[#f5b35c]", chip: "bg-[#f5b35c]/15 text-[#f8c47e] ring-[#f5b35c]/30" },
  short: { ring: "text-[#f2867c]", chip: "bg-[#f2867c]/15 text-[#f7a49c] ring-[#f2867c]/30" },
} as const;

/** A ring that fills to `percent`, with the figure in the middle. */
function Ring({ percent, className, size = 88, children }: { percent: number; className?: string; size?: number; children: ReactNode }) {
  const r = 40;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
        <circle cx={50} cy={50} r={r} fill="none" strokeWidth={10} className="stroke-current opacity-15" />
        <circle cx={50} cy={50} r={r} fill="none" strokeWidth={10} strokeLinecap="round" className={cn("stroke-current transition-[stroke-dashoffset] duration-1000", className)} strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(100, percent)) / 100)} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

/** The reserve fund: the one figure that says whether the platform can pay. */
function ReserveCard({ data }: P) {
  const m = data.money;
  const state = RESERVE_TEXT[m.reserveState];
  const style = STATE_STYLE[m.reserveState];
  const cover = coverage(m.reserveFundCents, m.roundExposureCents);
  const toLimit = m.reserveAlertBelowCents - m.reserveFundCents;
  return (
    <div className="relative col-span-2 flex flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-navy-900 via-navy-800 to-navy-700 p-5 text-white shadow-[0_12px_32px_-12px_rgba(11,31,58,0.55)] sm:p-6 xl:row-span-2">
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 size-64 rounded-full bg-green-500/10 blur-2xl" />
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-semibold tracking-wide text-navy-200 uppercase">
            <Icon name="vault" className="size-4" /> Reserve fund
          </p>
          <p className={cn("mt-2 font-heading text-[34px] leading-none font-bold sm:text-[40px]", m.reserveFundCents < 0 && "text-[#f7a49c]")}>
            <LiveMoney cents={m.reserveFundCents} />
          </p>
          <span className={cn("mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1", style.chip)}>
            <span className="size-1.5 rounded-full bg-current" />
            {state.label}
            {m.reserveState !== "ok" && toLimit > 0 && ` · ${formatCents(toLimit)} below the alert limit`}
          </span>
          {m.reserveBacked === false && m.freeReserveCents !== null && (
            <p role="alert" className="mt-2 text-xs font-semibold text-[#f7a49c]">
              The wallets back only {formatCents(Math.max(0, m.freeReserveCents))} of it. Check the Wallet page.
            </p>
          )}
        </div>
        <Ring percent={cover} className={style.ring}>
          <span className="font-heading text-lg leading-none font-bold">{cover}%</span>
          <span className="mt-0.5 text-[10px] text-navy-200">covered</span>
        </Ring>
      </div>
      <div className="relative mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-4 text-sm">
        <div>
          <p className="text-xs text-navy-200">Open rounds could need</p>
          <p className="mt-0.5 font-semibold tabular">{formatCents(m.roundExposureCents)}</p>
        </div>
        <div>
          <p className="text-xs text-navy-200">Alert below</p>
          <p className="mt-0.5 font-semibold tabular">{formatCents(m.reserveAlertBelowCents)}</p>
        </div>
        {m.walletsCents !== null && (
          <>
            <div>
              <p className="text-xs text-navy-200">In our wallets</p>
              <p className="mt-0.5 font-semibold tabular">{formatCents(m.walletsCents)}</p>
            </div>
            <div>
              <p className="text-xs text-navy-200">Free after investors</p>
              <p className={cn("mt-0.5 font-semibold tabular", m.reserveBacked === false && "text-[#f7a49c]")}>{formatCents(m.freeReserveCents ?? 0)}</p>
            </div>
          </>
        )}
        <div>
          <p className="text-xs text-navy-200">Reserve paid for companies</p>
          <p className="mt-0.5 font-semibold tabular">{formatCents(m.debtToReserveCents)}</p>
        </div>
        <div>
          <p className="text-xs text-navy-200">Ledger</p>
          <p className={cn("mt-0.5 font-semibold", m.ledger && !m.ledger.balanced && "text-[#f7a49c]")}>
            {m.ledger === null ? "Not checked yet" : m.ledger.balanced ? "Balanced" : `Off by ${formatCents(m.ledger.differenceCents)}`}
            {m.ledger && <span className="ml-1 text-xs font-normal text-navy-200">· {ago(m.ledger.checkedAt, Date.parse(data.generatedAt))}</span>}
          </p>
        </div>
      </div>
      <Link href="/treasury" className="relative mt-4 inline-flex items-center gap-1 self-start text-sm font-semibold text-green-300 hover:text-green-200">
        Open treasury <Icon name="chevronRight" className="size-4" />
      </Link>
    </div>
  );
}

type Tone = "navy" | "green" | "caution" | "danger" | "mist";
const TONES: Record<Tone, string> = {
  navy: "bg-navy-50 text-navy-800",
  green: "bg-green-50 text-green-700",
  caution: "bg-caution-50 text-caution-700",
  danger: "bg-danger-50 text-danger-700",
  mist: "bg-mist-100 text-ink-500",
};

/** A money card: icon, label, the counting figure and one line of detail. */
function MoneyCard({ label, icon, tone, cents, foot, href, alert = false }: { label: string; icon: IconName; tone: Tone; cents: number; foot?: ReactNode; href?: string; alert?: boolean }) {
  const body = (
    <>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", TONES[tone])}>
          <Icon name={icon} className="size-[18px]" />
        </span>
        <p className="min-w-0 truncate text-[13px] font-semibold text-ink-500">{label}</p>
      </div>
      <p className={cn("mt-3 truncate font-heading text-[22px] leading-tight font-bold", alert ? "text-caution-700" : "text-ink-900")}>
        <LiveMoney cents={cents} />
      </p>
      {foot && <p className="mt-1 truncate text-xs text-ink-400">{foot}</p>}
    </>
  );
  const box = "card group flex min-w-0 flex-col p-4 transition hover:-translate-y-0.5 hover:shadow-md sm:p-5";
  return href ? (
    <Link href={href} className={cn(box, "hover:border-navy-200")}>
      {body}
    </Link>
  ) : (
    <div className={box}>{body}</div>
  );
}

/** Reserve, then where the rest of the money is: wallets, investments, revenue, company balances, expenses. */
export function MoneyCards({ data }: P) {
  const m = data.money;
  return (
    <section className="flex flex-col gap-3" aria-label="Money right now">
      <GroupLabel title="Money right now" note="Live balances. They don't change with the filter." />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <ReserveCard data={data} />
        <MoneyCard label="Investors' wallets" icon="wallet" tone="navy" cents={m.investorWalletsCents} foot={`${formatCents(m.investorPendingCents)} on the way out`} href="/investors" />
        <MoneyCard label="Running investments" icon="briefcase" tone="green" cents={m.runningInvestmentsCents} foot="Held until payout" />
        <MoneyCard label="Companies owe admin" icon="building" tone="caution" cents={m.companiesOweCents} foot="To collect in cash" alert={m.companiesOweCents > 0} href="/companies" />
        <MoneyCard label="Admin owes companies" icon="bank" tone="navy" cents={m.adminOwesCompaniesCents} foot="To pay in cash" href="/companies" />
        <MoneyCard label="Platform revenue" icon="coins" tone="green" cents={m.platformRevenueCents} foot="All time: withdrawal fees kept" href="/treasury" />
        <MoneyCard label="Available in wallets" icon="users" tone="mist" cents={m.investorAvailableCents} foot="Investors can spend or withdraw" />
        <MoneyCard label="Expenses, all time" icon="document" tone="danger" cents={m.expensesAllTimeCents} foot="Recorded by admins" />
        <MoneyCard label="Pending withdrawals" icon="clock" tone="caution" cents={m.investorPendingCents} foot="Leaving investors' wallets" href="/withdrawals" />
      </div>
    </section>
  );
}

/* ------------------------------ coming payouts ------------------------------ */

const WITHIN: Record<ObligationWindow["within"], string> = { "24h": "Next 24 hours", "7d": "Next 7 days", "30d": "Next 30 days" };

function PayoutCard({ w, heldCents }: { w: ObligationWindow; heldCents: number }) {
  const cover = coverage(heldCents, w.totalCents);
  const tone = w.totalCents === 0 || cover >= 100 ? "green" : cover >= 60 ? "caution" : "danger";
  const ring = { green: "text-green-500", caution: "text-caution-700", danger: "text-danger-700" }[tone];
  const word = { green: "Covered", caution: "Partly covered", danger: "Not covered" }[tone];
  return (
    <div className="card flex items-center gap-4 p-4 sm:p-5">
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-ink-500">{WITHIN[w.within]}</p>
        <p className="mt-1 font-heading text-[24px] leading-tight font-bold text-ink-900">
          <LiveMoney cents={w.totalCents} />
        </p>
        <p className="mt-1 text-xs text-ink-500">
          {formatNumber(w.investments)} investment{w.investments === 1 ? "" : "s"} · {formatCents(w.principalCents)} in
        </p>
        <p className={cn("mt-0.5 text-xs font-semibold", w.profitCents > 0 ? "text-green-700" : w.profitCents < 0 ? "text-danger-700" : "text-ink-400")}>
          {w.profitCents >= 0 ? "+" : "−"}
          {formatCents(Math.abs(w.profitCents))} return
        </p>
      </div>
      <Ring percent={cover} className={ring} size={78}>
        <span className="font-heading text-[15px] leading-none font-bold text-ink-900">{cover}%</span>
        <span className="mt-0.5 text-[9px] text-ink-400">{word}</span>
      </Ring>
    </div>
  );
}

/** What investors must be paid soon, and how much of it the money held covers. */
export function PayoutCards({ data }: P) {
  const o = data.obligations;
  const held = o.reserveFundCents + data.money.runningInvestmentsCents;
  return (
    <section className="flex flex-col gap-3" aria-label="Coming payouts">
      <GroupLabel title="Coming payouts" note={`Principal plus return due to investors. Covered from money held: ${formatCents(held)} (pools and reserve).`} />
      <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-3">
        {o.windows.map((w) => (
          <PayoutCard key={w.within} w={w} heldCents={held} />
        ))}
      </div>
      {o.shortSoon.length > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-danger-50 bg-danger-50/60 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-danger-700">
            <Icon name="alert" className="size-4" /> Rounds short of money before payout
          </p>
          {o.shortSoon.map((r) => (
            <Link key={r.productId} href={`/companies/${r.companyId}`} className="flex flex-wrap justify-between gap-2 text-sm hover:underline">
              <span className="font-semibold text-ink-900">
                {r.name} <span className="font-normal text-ink-500">· {r.companyName}</span>
              </span>
              <span className="tabular text-danger-700">short {formatCents(r.shortCents)}</span>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

/* --------------------------------- countdowns ------------------------------- */

const KIND_STYLE: Record<EventKind, { chip: string; bar: string; icon: IconName }> = {
  closing: { chip: "bg-caution-50 text-caution-700", bar: "bg-caution-700", icon: "clock" },
  payout: { chip: "bg-green-50 text-green-700", bar: "bg-green-500", icon: "coins" },
  opening: { chip: "bg-navy-50 text-navy-800", bar: "bg-navy-700", icon: "calendar" },
  slot: { chip: "bg-mist-100 text-ink-700", bar: "bg-navy-400", icon: "chart" },
};

const two = (n: number) => String(n).padStart(2, "0");

/** DD HH MM SS in boxes, ticking every second. */
function Timer({ at, start }: { at: string; start: number }) {
  const now = useNow(start);
  const t = timeLeft(at, now);
  const urgent = !t.done && Date.parse(at) - now < 3_600_000;
  if (t.done) return <p className="font-heading text-2xl font-bold text-green-700">Now</p>;
  const parts = [
    ...(t.days ? [{ v: String(t.days), l: "days" }] : []),
    { v: two(t.hours), l: "hrs" },
    { v: two(t.minutes), l: "min" },
    { v: two(t.seconds), l: "sec" },
  ];
  return (
    <time dateTime={at} className="flex items-end gap-1.5">
      {parts.map((p, i) => (
        <span key={p.l} className="flex items-end gap-1.5">
          <span className="flex flex-col items-center">
            <span className={cn("min-w-10 rounded-lg px-1.5 py-1 text-center font-heading text-[20px] leading-none font-bold tabular", urgent ? "bg-caution-50 text-caution-700" : "bg-navy-900 text-white")}>{p.v}</span>
            <span className="mt-1 text-[10px] font-semibold tracking-wide text-ink-400 uppercase">{p.l}</span>
          </span>
          {i < parts.length - 1 && <span className="pb-5 font-bold text-ink-400">:</span>}
        </span>
      ))}
    </time>
  );
}

function EventCard({ e, start }: { e: UpcomingEvent; start: number }) {
  const look = KIND_STYLE[e.kind];
  const title = e.href ? (
    <Link href={e.href} className="truncate font-semibold text-ink-900 after:absolute after:inset-0 hover:text-green-700">
      {e.title}
    </Link>
  ) : (
    <span className="truncate font-semibold text-ink-900">{e.title}</span>
  );
  return (
    <div className="card relative flex min-w-0 flex-col gap-3 p-4 transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between gap-2">
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold", look.chip)}>
          <Icon name={look.icon} className="size-3.5" />
          {EVENT_TEXT[e.kind].label}
        </span>
        {e.kind !== "slot" && <span className="text-xs text-ink-400 tabular">{formatCents(e.amountCents)}</span>}
      </div>
      <div className="flex min-w-0 flex-col">
        {title}
        <span className="truncate text-xs text-ink-500">{e.subtitle}</span>
      </div>
      <div>
        <p className="mb-1.5 text-[11px] font-semibold text-ink-400">{EVENT_TEXT[e.kind].verb}</p>
        <Timer at={e.at} start={start} />
      </div>
      {e.raised !== null && (
        <div>
          <div className="flex justify-between text-[11px] text-ink-500">
            <span>Raised</span>
            <span className="tabular font-semibold text-ink-700">{e.raised}%</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-mist-100">
            <div className={cn("h-full rounded-full transition-[width] duration-700", look.bar)} style={{ width: `${e.raised}%` }} />
          </div>
        </div>
      )}
    </div>
  );
}

/** Every clock, soonest first: funding closing, payout days, rounds opening, high risk slots ending. */
export function CountdownCards({ data, start }: P & { start: number }) {
  const events = upcomingEvents(data.countdowns, Date.parse(data.generatedAt));
  return (
    <section className="flex flex-col gap-3" aria-label="Countdowns">
      <GroupLabel
        title="Countdowns"
        note="Soonest first, to the second."
        right={
          <span className="flex flex-wrap gap-1.5">
            {(Object.keys(EVENT_TEXT) as EventKind[]).map((k) => (
              <span key={k} className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold", KIND_STYLE[k].chip)}>
                {EVENT_TEXT[k].label}
              </span>
            ))}
          </span>
        }
      />
      {events.length ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
          {events.map((e) => (
            <EventCard key={e.key} e={e} start={start} />
          ))}
        </div>
      ) : (
        <div className="card p-6 text-center text-sm text-ink-400">No round is closing, paying or opening, and no slot is running.</div>
      )}
    </section>
  );
}
