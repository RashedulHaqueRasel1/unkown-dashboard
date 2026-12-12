import { TRUST_CHECKS, categoryOptions, legalStructureLabel } from "@/lib/companies/labels";
import type { ProfileInput, profileStrength } from "@/lib/companies/profile";
import { cn } from "@/lib/utils/cn";
import { countryName, humanize, initials, parseDollarsToCents } from "@/lib/utils/format";
import { Icon, type IconName } from "@/components/ui";
import type { TrustCheck } from "@/types/companies";

type Strength = ReturnType<typeof profileStrength>;

const LEVEL = {
  weak: { label: "Needs more", bar: "bg-caution-700", text: "text-caution-700" },
  good: { label: "Good", bar: "bg-navy-900", text: "text-navy-900" },
  strong: { label: "Strong", bar: "bg-green-500", text: "text-green-700" },
} as const;

/** How much of what investors look for is filled in, and what's left. */
export function ProfileStrengthCard({ strength }: { strength: Strength }) {
  const level = LEVEL[strength.level];
  const missing = strength.items.filter((i) => !i.done);
  return (
    <section aria-labelledby="strength-title" className="card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="strength-title" className="label-caps text-ink-400">
            Trust profile
          </h2>
          <p className="mt-1 flex items-baseline gap-1.5">
            <span className="tabular font-heading text-[32px] leading-none font-bold text-ink-900">{strength.score}</span>
            <span className="text-sm text-ink-500">/ 100</span>
          </p>
        </div>
        <span className={cn("rounded-full bg-mist-100 px-2.5 py-1 text-xs font-semibold", level.text)}>{level.label}</span>
      </div>
      <div className="mt-4 h-2 overflow-hidden rounded-full bg-mist-100" role="progressbar" aria-valuenow={strength.score} aria-valuemin={0} aria-valuemax={100} aria-label="Trust profile complete">
        <div className={cn("h-full rounded-full transition-[width] duration-500 ease-[var(--ease-luxe)] motion-reduce:transition-none", level.bar)} style={{ width: `${strength.score}%` }} />
      </div>
      <ul className="mt-4 flex flex-col gap-2 text-sm">
        {strength.items.map((item) => (
          <li key={item.key} className="flex items-center gap-2.5">
            <span
              className={cn("flex size-5 shrink-0 items-center justify-center rounded-full", item.done ? "bg-green-50 text-green-700" : "border border-mist-300 text-transparent")}
              aria-hidden="true"
            >
              <Icon name="check" className="size-3.5" />
            </span>
            <span className={item.done ? "text-ink-500 line-through decoration-mist-300" : "text-ink-900"}>{item.label}</span>
            <span className="sr-only">{item.done ? "done" : "missing"}</span>
          </li>
        ))}
      </ul>
      {missing.length === 0 && <p className="mt-4 rounded-xl bg-green-50 px-3 py-2 text-xs font-medium text-green-700">Everything investors look for is here.</p>}
    </section>
  );
}

function Fact({ icon, children }: { icon: IconName; children: React.ReactNode }) {
  return (
    <li className="flex min-w-0 items-center gap-2 text-ink-700">
      <Icon name={icon} className="size-4 shrink-0 text-ink-400" />
      <span className="truncate">{children}</span>
    </li>
  );
}

const compactUsd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact", maximumFractionDigits: 1 });

/** The top of the company page as investors will see it, updating as the form is filled in. */
export function CompanyPreviewCard({ values, verified, checks }: { values: ProfileInput; verified: boolean; checks: TrustCheck[] }) {
  const name = values.name.trim() || "Company name";
  const category = values.category ? (categoryOptions(values.category, humanize).find((c) => c.value === values.category)?.label ?? humanize(values.category)) : null;
  const place = [values.city.trim(), values.hqCountry ? countryName(values.hqCountry) : ""].filter(Boolean).join(", ");
  const revenue = values.annualRevenue.trim() ? parseDollarsToCents(values.annualRevenue) : null;
  const leaders = values.leaders.filter((l) => l.name.trim());

  return (
    <section aria-labelledby="preview-title" className="card overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-mist-200 bg-mist-50 px-5 py-3">
        <h2 id="preview-title" className="label-caps text-ink-400">
          Investor preview
        </h2>
        <span className="inline-flex items-center gap-1 text-xs text-ink-500">
          <Icon name="eye" className="size-3.5" />
          Live
        </span>
      </div>
      <div className="p-5">
        <div className="flex items-start gap-3">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-navy-900 font-heading text-lg font-bold text-white" aria-hidden="true">
            {values.name.trim() ? initials(values.name) : <Icon name="building" className="size-6" />}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className={cn("font-heading text-lg leading-tight font-bold", values.name.trim() ? "text-ink-900" : "text-ink-400")}>{name}</p>
              {verified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2 py-0.5 text-[11px] font-semibold text-green-700">
                  <Icon name="shield" className="size-3" />
                  Verified
                </span>
              )}
            </div>
            <p className="mt-1 line-clamp-2 text-sm text-ink-500">{values.tagline.trim() || "Your tagline shows here."}</p>
          </div>
        </div>

        <ul className="mt-4 grid grid-cols-1 gap-2 text-sm">
          {category && <Fact icon="briefcase">{category}{values.foundedYear.trim() && ` · Since ${values.foundedYear.trim()}`}</Fact>}
          {place && <Fact icon="pin">{place}</Fact>}
          {values.legalStructure && <Fact icon="scale">{legalStructureLabel(values.legalStructure)}</Fact>}
          {values.website.trim() && <Fact icon="globe">{values.website.trim().replace(/^https?:\/\//, "")}</Fact>}
        </ul>

        {(values.employees.trim() || revenue !== null) && (
          <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-mist-50 p-3">
            <div>
              <dt className="label-caps text-ink-400">Team</dt>
              <dd className="tabular mt-0.5 font-semibold text-ink-900">{values.employees.trim() || "—"}</dd>
            </div>
            <div>
              <dt className="label-caps text-ink-400">Revenue</dt>
              <dd className="tabular mt-0.5 font-semibold text-ink-900">{revenue === null ? "—" : compactUsd.format(revenue / 100)}</dd>
            </div>
          </dl>
        )}

        {leaders.length > 0 && (
          <div className="mt-4 flex items-center gap-2">
            <div className="flex -space-x-2" aria-hidden="true">
              {leaders.slice(0, 4).map((l, i) => (
                <span key={i} className="flex size-8 items-center justify-center rounded-full border-2 border-white bg-navy-700 text-[11px] font-semibold text-white">
                  {initials(l.name)}
                </span>
              ))}
            </div>
            <p className="min-w-0 truncate text-xs text-ink-500">
              {leaders[0].name.trim()}
              {leaders[0].role.trim() && `, ${leaders[0].role.trim()}`}
              {leaders.length > 1 && ` and ${leaders.length - 1} more`}
            </p>
          </div>
        )}

        <div className="mt-4 border-t border-mist-200 pt-4">
          <p className="flex items-center justify-between text-xs">
            <span className="font-semibold text-ink-900">Checked by Unisonex</span>
            <span className="tabular text-ink-500">
              {checks.length} of {TRUST_CHECKS.length}
            </span>
          </p>
          <div className="mt-2 flex gap-1" aria-hidden="true">
            {TRUST_CHECKS.map((c) => (
              <span key={c.value} className={cn("h-1.5 flex-1 rounded-full", checks.includes(c.value) ? "bg-green-500" : "bg-mist-200")} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
