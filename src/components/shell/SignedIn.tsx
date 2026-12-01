import type { ReactNode } from "react";
import { requireStaff } from "@/lib/auth/require-staff";
import { ErrorState, Skeleton } from "@/components/ui";
import type { Permission } from "@/lib/permissions";
import type { Portal, StaffUser } from "@/types/auth";
import { ConsolePage } from "./ConsoleShell";

/**
 * Renders its children for the signed-in staff user. A visitor whose session
 * has ended goes to sign in; a screen for the other portal, or behind a
 * permission they lack, is a 404. If the account can't be loaded, the screen
 * says so with "Try again" instead of showing anything made up.
 */
export async function SignedIn({
  portal,
  permission,
  children,
}: {
  portal?: Portal;
  permission?: Permission;
  children: (user: StaffUser) => ReactNode;
}) {
  const viewer = await requireStaff({ portal, permission });
  if (viewer.state === "unavailable") {
    return (
      <ConsolePage>
        <ErrorState title="We can't load your account" message={viewer.error.message} />
      </ConsolePage>
    );
  }
  return children(viewer.user);
}

/** What the console shows while it checks who is signed in. */
export function ConsoleSkeleton() {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]" aria-busy="true">
      <div className="hidden border-r border-sand-200 px-6 py-6 lg:block">
        <Skeleton className="h-8 w-36" />
        <div className="mt-8 space-y-3">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-6 w-full" />
          ))}
        </div>
      </div>
      <div>
        <div className="h-16 border-b border-sand-200" />
        <ConsolePage>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="mt-6 h-40 w-full" />
        </ConsolePage>
      </div>
      <span className="sr-only">Loading…</span>
    </div>
  );
}
