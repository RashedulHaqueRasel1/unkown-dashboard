import { Fragment } from "react";
import { EmptyState, Facts, Panel } from "@/components/ui";
import { formatCents } from "@/lib/utils/format";
import type { AdminWallet, CompanyLedger } from "@/types/treasury";
import { BalanceCell } from "./FundingSummary";

const cents = (n: number, strong = false) => <span className={strong ? "font-semibold tabular" : "tabular"}>{formatCents(n)}</span>;

/**
 * The admin wallet in parts (09, "Round money"): all money comes in and goes
 * out here, so each kind is shown on its own line: investors' money, money
 * with companies, the reserve fund and the platform's income.
 */
export function AdminWalletPanel({ wallet: w }: { wallet: AdminWallet }) {
  return (
    <Panel title="Admin wallet, by part">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section>
          <h3 className="text-[13px] font-semibold text-ink-900">Investors</h3>
          <Facts
            items={[
              { label: "Funding raised, all time", value: cents(w.fundingRaisedCents) },
              { label: "Paid to investors, all time", value: cents(w.paidToInvestorsCents) },
              { label: "In investors' wallets now", value: cents(w.investorWalletsCents) },
              { label: "In running investments now", value: cents(w.runningInvestmentsCents) },
            ]}
          />
        </section>
        <section>
          <h3 className="text-[13px] font-semibold text-ink-900">Companies (cash)</h3>
          <Facts
            items={[
              { label: "Admin paid companies (Pay)", value: cents(w.paidToCompaniesCents) },
              { label: "Companies gave the admin (Add dollars)", value: cents(w.receivedFromCompaniesCents) },
              { label: "Companies owe the admin", value: <span className="font-semibold text-danger-700 tabular">{formatCents(w.companiesOweCents)}</span> },
              { label: "Admin owes companies", value: <span className="font-semibold text-green-700 tabular">{formatCents(w.adminOwesCompaniesCents)}</span> },
            ]}
          />
        </section>
        <section>
          <h3 className="text-[13px] font-semibold text-ink-900">Platform</h3>
          <Facts
            items={[
              { label: "Reserve fund", value: cents(w.reserveFundCents, true) },
              { label: "Of company debt, the reserve covered", value: cents(w.debtToReserveCents) },
              { label: "Platform income (fees)", value: cents(w.platformRevenueCents) },
            ]}
          />
        </section>
      </div>
    </Panel>
  );
}

/** Each company's account with the admin, round by round, with every company's total at the foot. */
export function CompanyLedgers({ companies }: { companies: CompanyLedger[] }) {
  const sum = (pick: (c: CompanyLedger) => number) => companies.reduce((n, c) => n + pick(c), 0);
  return (
    <Panel title="Company accounts">
      {companies.length === 0 ? (
        <EmptyState icon="layers" title="No rounds yet">
          Companies show here once one of their rounds is approved.
        </EmptyState>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <caption className="sr-only">Company accounts by round</caption>
            <thead>
              <tr className="border-b border-mist-200 text-left text-xs text-ink-500">
                <th scope="col" className="py-2 pr-3 font-medium">Company / round</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">From investors</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">Admin paid</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">Company gave</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">Debt</th>
                <th scope="col" className="py-2 font-medium">Balance</th>
              </tr>
            </thead>
            <tbody>
              {companies.map((c) => (
                <Fragment key={c.companyId}>
                  <tr className="border-b border-mist-200 bg-mist-50 font-semibold text-ink-900">
                    <th scope="row" className="py-2 pr-3 text-left">
                      <a href={`/companies/${encodeURIComponent(c.companyId)}`} className="underline-offset-2 hover:underline">
                        {c.name}
                      </a>
                    </th>
                    <td className="py-2 pr-3 text-right tabular">{formatCents(c.raisedCents)}</td>
                    <td className="py-2 pr-3 text-right tabular">{formatCents(c.paidCents)}</td>
                    <td className="py-2 pr-3 text-right tabular">{formatCents(c.receivedCents)}</td>
                    <td className="py-2 pr-3 text-right tabular">{formatCents(c.debtCents)}</td>
                    <td className="py-2">
                      <BalanceCell cents={c.balanceCents} />
                    </td>
                  </tr>
                  {c.rounds.map((r) => (
                    <tr key={`${r.productId}-${r.round}`} className="border-b border-mist-100 text-ink-700">
                      <th scope="row" className="py-1.5 pr-3 pl-4 text-left font-normal">
                        {`${r.name}, round ${r.round} (${r.plan === "low_risk" ? "Low risk" : "High risk"})`}
                      </th>
                      <td className="py-1.5 pr-3 text-right tabular">{formatCents(r.raisedCents)}</td>
                      <td className="py-1.5 pr-3 text-right tabular">{formatCents(r.releasedCents)}</td>
                      <td className="py-1.5 pr-3 text-right tabular">{formatCents(r.repaidCents)}</td>
                      <td className="py-1.5 pr-3 text-right tabular">{formatCents(r.debtCents)}</td>
                      <td className="py-1.5">
                        <BalanceCell cents={r.balanceCents} />
                      </td>
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
            <tfoot>
              <tr className="font-semibold text-ink-900">
                <th scope="row" className="py-2 pr-3 text-left">All companies</th>
                <td className="py-2 pr-3 text-right tabular">{formatCents(sum((c) => c.raisedCents))}</td>
                <td className="py-2 pr-3 text-right tabular">{formatCents(sum((c) => c.paidCents))}</td>
                <td className="py-2 pr-3 text-right tabular">{formatCents(sum((c) => c.receivedCents))}</td>
                <td className="py-2 pr-3 text-right tabular">{formatCents(sum((c) => c.debtCents))}</td>
                <td className="py-2">
                  <BalanceCell cents={sum((c) => c.balanceCents)} />
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </Panel>
  );
}
