import { Suspense, type ReactNode } from "react";
import { requireStaff, type Area } from "@/lib/auth/require-staff";
import { ErrorState, Skeleton } from "@/components/ui";
import type { Permission } from "@/lib/permissions";
import type { StaffUser } from "@/types/auth";
import type { ActingAs } from "@/types/companies";
import { ConsolePage } from "./ConsoleShell";
import { ListSkeleton } from "./Skeletons";

export type SignedInConsole = { user: StaffUser; actingAs: ActingAs | null };

type SignedInProps = {
  area?: Area;
  permission?: Permission;
  children: (console: SignedInConsole) => ReactNode;
};

/**
 * Renders its children for the signed-in staff user. A visitor whose session
 * has ended goes to sign in; a screen for the other area, or behind a
 * permission they lack, is a 404. If the account can't be loaded, the screen
 * says so with "Try again" instead of showing anything made up.
 *
 * The session check asks the API on every request, so it sits behind its own
 * <Suspense>: the screen shows `fallback` (its skeleton) while it loads, and
 * moving between screens never waits on a blank page (instant navigation).
 */
export function SignedIn({ fallback = <ListSkeleton />, ...props }: SignedInProps & { fallback?: ReactNode }) {
  return (
    <Suspense fallback={fallback}>
      <SessionCheck {...props} />
    </Suspense>
  );
}

async function SessionCheck({ area, permission, children }: SignedInProps) {
  const viewer = await requireStaff({ area, permission });
  if (viewer.state === "unavailable") {
    return (
      <ConsolePage>
        <ErrorState title="We can't load your account" message={viewer.error.message} />
      </ConsolePage>
    );
  }
  return children({ user: viewer.user, actingAs: viewer.actingAs });
}

/** What the console shows while it checks who is signed in. */
export function ConsoleSkeleton() {
  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]" aria-busy="true">
      <div className="hidden bg-navy-900 px-6 py-6 lg:block">
        <Skeleton className="h-8 w-36 bg-navy-800" />
        <div className="mt-8 space-y-3">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-6 w-full bg-navy-800" />
          ))}
        </div>
      </div>
      <div>
        <div className="h-16 border-b border-mist-200 bg-white" />
        <ListSkeleton />
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
