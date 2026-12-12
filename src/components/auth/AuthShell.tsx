import type { ReactNode } from "react";
import { Logo } from "@/components/ui";
import type { Portal } from "@/types/auth";

/**
 * The frame for sign-in and invite pages. On wide screens a navy brand panel
 * (the logo, the tagline and the block pattern from the brand kit) sits beside
 * one narrow column with the form; on phones only the column shows, with the
 * colour logo above it.
 */
export function AuthShell({ portal, children }: { portal: Portal; children: ReactNode }) {
  const portalName = portal === "admin" ? "Admin console" : "Company portal";
  return (
    <main id="main" className="grid min-h-dvh bg-canvas lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <BrandPanel portalName={portalName} />

      <div className="flex flex-col items-center px-4 py-12 sm:justify-center sm:py-16">
        <div className="w-full max-w-md">
          <div className="flex items-center justify-between gap-3 lg:hidden">
            <Logo className="h-9 w-auto" priority />
            <span className="rounded-lg bg-navy-50 px-2.5 py-1 text-xs font-semibold text-navy-800">{portalName}</span>
          </div>
          <div className="card mt-8 p-6 sm:p-8 lg:mt-0">{children}</div>
          <p className="mt-6 text-center text-xs text-ink-500">Staff only. Every sign-in is recorded in the audit log.</p>
        </div>
      </div>
    </main>
  );
}

/** Which blocks of the 5 × 6 pattern are white, and the one that is green: the logo's shape, larger. */
const WHITE = new Set([6, 11, 13, 16, 17, 18]);
const GREEN = 8;
const QUIET = new Set([1, 5, 9, 14, 20, 23, 27]);

function BrandPanel({ portalName }: { portalName: string }) {
  return (
    <aside className="relative hidden overflow-hidden bg-navy-900 px-12 py-12 text-white lg:flex lg:flex-col xl:px-16">
      <Logo tone="white" className="relative z-10 h-10 w-auto self-start" priority />

      <div className="relative z-10 mt-auto max-w-md pt-16">
        <p className="flex items-center gap-3 text-xs font-semibold tracking-[0.18em] text-navy-200 uppercase">
          <span aria-hidden="true" className="h-0.5 w-8 rounded-full bg-green-500" />
          {portalName}
        </p>
        <p className="mt-5 font-heading text-[40px] leading-[1.05] font-extrabold tracking-[-0.02em] text-white xl:text-5xl">Build Future Together</p>
        <p className="mt-4 text-lg text-navy-200">
          Run the platform that connects investors with growing companies: applications, products, money and payouts, all in one place.
        </p>
      </div>

      <p className="relative z-10 mt-12 text-xs text-navy-300">Investing involves risk, including loss of capital.</p>

      {/* Behind everything, fading out before the words so they always read cleanly. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 -right-16 grid grid-cols-5 gap-4 [mask-image:linear-gradient(to_bottom,black_68%,transparent_100%)] xl:-right-4"
      >
        {Array.from({ length: 30 }, (_, i) => (
          <span
            key={i}
            className={
              i === GREEN
                ? "size-16 -translate-y-6 rounded-2xl bg-green-500"
                : WHITE.has(i)
                  ? "size-16 rounded-2xl bg-white"
                  : QUIET.has(i)
                    ? "size-16 rounded-2xl bg-navy-700/70"
                    : "size-16 rounded-2xl bg-navy-800/70"
            }
          />
        ))}
      </div>
    </aside>
  );
}
