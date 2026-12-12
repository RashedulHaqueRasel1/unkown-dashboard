import type { ReactNode } from "react";
import { consoleCaption, navFor, roleLabel } from "@/lib/navigation/console";
import { can } from "@/lib/permissions";
import { cn } from "@/lib/utils/cn";
import { initials } from "@/lib/utils/format";
import { Icon } from "@/components/ui";
import { InboxCountProvider } from "@/components/dashboard/InboxCount";
import type { StaffUser } from "@/types/auth";
import type { ActingAs } from "@/types/companies";
import { ActingAsBar, MobileMenu, PageTitleBar, SideNav, SignOutButton } from "./ConsoleNav";
import { KeyboardShortcuts } from "./KeyboardShortcuts";
import { NotificationBell } from "@/components/notifications/NotificationBell";

/**
 * The console's frame for one signed-in person (plan, section 4): their menu
 * on the left (a menu button on phones), the page title and who they are on
 * top, and the bars that must always show: the test environment, a
 * suspended company, and "Acting as …" while an admin acts as a company.
 */
export function ConsoleShell({ user, actingAs, children }: { user: StaffUser; actingAs: ActingAs | null; children: ReactNode }) {
  const groups = navFor(user, actingAs);
  const caption = consoleCaption(user, actingAs);

  const showsInbox = user.kind === "admin" && !actingAs && can(user, "dashboard.read");

  return (
    <InboxCountProvider enabled={showsInbox}>
      <KeyboardShortcuts />
      <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <SideNav groups={groups} caption={caption} />
        </aside>

        <div className="flex min-h-dvh min-w-0 flex-col">
          {actingAs && <ActingAsBar name={actingAs.name} />}
          {user.environment === "test" && <TestEnvironmentBar />}
          {user.company?.status === "suspended" && <SuspendedCompanyBar name={user.company.name} />}

          <header className="sticky top-0 z-30 border-b border-mist-200 bg-white/90 backdrop-blur">
            <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
              <MobileMenu groups={groups} caption={caption} />
              <div className="min-w-0 flex-1">
                <PageTitleBar groups={groups} />
              </div>
              {user.kind === "company_user" && <NotificationBell />}
              <div className="flex min-w-0 items-center gap-3">
                <div className="hidden min-w-0 text-right sm:block">
                  <p className="truncate text-sm font-semibold text-ink-900">{user.name}</p>
                  <p className="truncate text-xs text-ink-500">{roleLabel(user, actingAs)}</p>
                </div>
                <span
                  aria-hidden="true"
                  className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-navy-900 font-heading text-sm font-bold text-white"
                >
                  {initials(user.name)}
                </span>
              </div>
              <SignOutButton />
            </div>
          </header>

          <main id="main" tabIndex={-1} className="flex-1 pb-12 focus:outline-none">
            {children}
          </main>
        </div>
      </div>
    </InboxCountProvider>
  );
}

/** On every screen of a test environment (flow F18). */
function TestEnvironmentBar() {
  return (
    <Bar tone="caution" icon="alert">
      Test environment. Money here isn&apos;t real.
    </Bar>
  );
}

/** A suspended company's people can look but not change anything (flow F1). */
function SuspendedCompanyBar({ name }: { name: string }) {
  return (
    <Bar tone="danger" icon="lock">
      {name} is suspended. You can view, not change.
    </Bar>
  );
}

function Bar({ tone, icon, children }: { tone: "caution" | "danger"; icon: "alert" | "lock"; children: ReactNode }) {
  return (
    <p
      role="status"
      className={cn(
        "flex items-center gap-2 px-4 py-2 text-[13px] font-medium sm:px-6 lg:px-8",
        tone === "caution" ? "bg-caution-50 text-caution-700" : "bg-danger-50 text-danger-700",
      )}
    >
      <Icon name={icon} className="size-4 shrink-0" />
      {children}
    </p>
  );
}

/** The width and side padding every console screen uses. Desktop first: tables get the room. */
export function ConsolePage({ children }: { children: ReactNode }) {
  return <div className="mx-auto w-full max-w-[84rem] px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">{children}</div>;
}

export function PageTitle({ children }: { children: ReactNode }) {
  return <h1 className="text-2xl font-bold sm:text-[28px]">{children}</h1>;
}
