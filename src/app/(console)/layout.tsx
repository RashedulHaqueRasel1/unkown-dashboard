import { ConsoleShell } from "@/components/shell/ConsoleShell";
import { ConsoleSkeleton, SignedIn } from "@/components/shell/SignedIn";

/**
 * Every screen after sign-in. proxy.ts sends visitors without a session to
 * /login first; SignedIn checks the session with the API and picks the menu
 * for the person's role (the company's, while an admin acts as one).
 *
 * Screens for one area check it themselves, with `<SignedIn area="admin">`,
 * `area="company"` or a `permission`, so anyone else gets a 404.
 */
export default function ConsoleLayout({ children }: LayoutProps<"/">) {
  return (
    <SignedIn fallback={<ConsoleSkeleton />}>
      {({ user, actingAs }) => (
        <ConsoleShell user={user} actingAs={actingAs}>
          {children}
        </ConsoleShell>
      )}
    </SignedIn>
  );
}
