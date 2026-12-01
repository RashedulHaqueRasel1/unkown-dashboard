import Link from "next/link";
import { Icon } from "@/components/ui";

/**
 * Every missing page, and every page this person may not open: both are a 404
 * so nobody learns which pages exist (plan, section 4).
 */
export default function NotFound() {
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center px-6 py-16 text-center">
      {/* A screen that turns someone away streams this in after its own title; this one replaces it, so the tab doesn't name the page. */}
      <title>Page not found · Vestora console</title>
      <span className="flex size-12 items-center justify-center rounded-xl border border-sand-200 text-ink-900">
        <Icon name="search" className="size-6" />
      </span>
      <h1 className="mt-4 text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 max-w-sm text-[15px] text-ink-500">Check the address, or go back to the dashboard.</p>
      <Link
        href="/"
        className="mt-6 inline-flex h-11 items-center rounded-full bg-pine-900 px-5 text-sm font-semibold text-white hover:bg-pine-700"
      >
        Go to the dashboard
      </Link>
    </main>
  );
}
