import type { ReactNode } from "react";
import { Monogram } from "@/components/ui";
import type { Portal } from "@/types/auth";

/** The frame for sign-in and invite pages: the mark, which portal this is, and one narrow column. */
export function AuthShell({ portal, children }: { portal: Portal; children: ReactNode }) {
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center bg-sand-50 px-4 py-12 sm:justify-center sm:py-16">
      <div className="w-full max-w-md">
        <p className="flex items-center gap-2.5 text-lg font-semibold tracking-[-0.02em] text-ink-900">
          <Monogram className="size-8" />
          Vestora
          <span className="label-mono ml-1 rounded-full border border-ink-900/15 px-2.5 py-1 text-ink-500">
            {portal === "admin" ? "Admin" : "Company portal"}
          </span>
        </p>
        <div className="mt-8 rounded-2xl border border-ink-900/10 bg-surface p-6 sm:p-8">{children}</div>
      </div>
    </main>
  );
}
