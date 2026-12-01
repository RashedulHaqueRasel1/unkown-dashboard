import type { ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

/** A titled block on a page: a hairline card, the title as an h2. */
export function Panel({ title, actions, children, className }: { title: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl border border-ink-900/10 p-5 sm:p-6", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{title}</h2>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Labels and values side by side: "Registration number · C-118220". */
export function Facts({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
      {items.map((item) => (
        <div key={item.label} className="min-w-0">
          <dt className="label-mono text-ink-400">{item.label}</dt>
          <dd className="mt-1 break-words text-ink-900">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A short message on the page: "Saved", or a warning with a link or a short list (a div, so it may hold one). */
export function Notice({ tone = "info", children }: { tone?: "info" | "success" | "caution"; children: ReactNode }) {
  return (
    <div
      role={tone === "success" ? "status" : undefined}
      className={cn(
        "rounded-xl border px-4 py-3 text-sm",
        tone === "success" && "border-success-700/20 bg-success-50 text-success-700",
        tone === "caution" && "border-caution-700/25 bg-caution-50 text-caution-700",
        tone === "info" && "border-ink-900/10 bg-sand-50 text-ink-700",
      )}
    >
      {children}
    </div>
  );
}
