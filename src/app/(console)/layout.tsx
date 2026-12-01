import { Suspense } from "react";
import { ConsoleShell } from "@/components/shell/ConsoleShell";
import { ConsoleSkeleton, SignedIn } from "@/components/shell/SignedIn";

/**
 * Every screen after sign-in. proxy.ts sends visitors without a session to
 * /login first; SignedIn checks the session with the API and picks the menu
 * for the person's role.
 *
 * Screens for one portal only check it themselves, with
 * `<SignedIn portal="admin">` or `permission`, so the other portal gets a 404.
 */
export default function ConsoleLayout({ children }: LayoutProps<"/">) {
  return (
    <Suspense fallback={<ConsoleSkeleton />}>
      <SignedIn>{(user) => <ConsoleShell user={user}>{children}</ConsoleShell>}</SignedIn>
    </Suspense>
  );
}
