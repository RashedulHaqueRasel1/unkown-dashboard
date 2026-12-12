"use client";

import Link from "next/link";
import { useParams, useSelectedLayoutSegment } from "next/navigation";
import { INVESTOR_TABS, investorTabHref } from "@/lib/investors/tabs";
import { cn } from "@/lib/utils/cn";

/**
 * The tab bar. It sits in the layout, so it never reloads; the open tab comes
 * from the address. Links prefetch, so a click shows the tab's skeleton at once.
 */
export function InvestorTabs() {
  const segment = useSelectedLayoutSegment();
  const investorId = String(useParams<{ id: string }>().id ?? "");
  return (
    <nav aria-label="Investor sections" className="mt-6 flex gap-1 overflow-x-auto overflow-y-hidden border-b border-mist-200 [scrollbar-width:none]">
      {INVESTOR_TABS.map((t) => {
        const current = (segment ?? null) === t.key;
        return (
          <Link
            key={t.label}
            href={investorTabHref(investorId, t.key)}
            scroll={false}
            aria-current={current ? "page" : undefined}
            className={cn(
              "relative inline-flex min-h-11 items-center px-4 text-sm whitespace-nowrap transition-colors",
              current ? "font-semibold text-ink-900" : "text-ink-500 hover:text-ink-900",
            )}
          >
            {t.label}
            {current && <span aria-hidden="true" className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-green-500" />}
          </Link>
        );
      })}
    </nav>
  );
}
