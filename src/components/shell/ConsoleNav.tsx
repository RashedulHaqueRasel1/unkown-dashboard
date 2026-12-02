"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMobileMenu } from "@/hooks/shell/useMobileMenu";
import { useSignOut } from "@/hooks/auth/useSignOut";
import { useStopActing } from "@/hooks/shell/useActing";
import { CONSOLE_HOME, isNavActive, titleFor, type NavGroup } from "@/lib/navigation/console";
import { cn } from "@/lib/utils/cn";
import { Icon, Monogram } from "@/components/ui";
import { InboxCount } from "@/components/dashboard/InboxCount";

/*
 * The parts of the shell that depend on the current path or open a menu.
 * Desktop (lg and up) gets the side menu; phones and tablets get a menu
 * button in the top bar that opens the same menu as a sheet.
 */

function Brand({ heading }: { heading: string }) {
  return (
    <Link href={CONSOLE_HOME} className="flex min-h-11 items-center gap-2.5 px-3">
      <Monogram className="size-7 shrink-0" />
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-semibold tracking-[-0.02em] text-ink-900">{heading}</span>
      </span>
    </Link>
  );
}

function NavList({ groups, pathname, onNavigate }: { groups: NavGroup[]; pathname: string | null; onNavigate?: () => void }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-5">
      {groups.map((group, i) => (
        <div key={group.label ?? i}>
          {group.label && <p className="label-mono px-3 pb-1.5 text-ink-400">{group.label}</p>}
          <ul className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const active = isNavActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition-colors lg:min-h-10",
                      active ? "bg-sand-100 font-semibold text-ink-900" : "text-ink-500 hover:bg-sand-50 hover:text-ink-900",
                    )}
                  >
                    <Icon name={item.icon} className="size-[18px] shrink-0" strokeWidth={active ? 2 : 1.6} />
                    {item.label}
                    {item.href === "/inbox" && <InboxCount />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** Desktop: the menu in a column on the left. */
export function SideNav({ groups, heading }: { groups: NavGroup[]; heading: string }) {
  const pathname = usePathname();
  return (
    <div className="sticky top-0 flex h-dvh flex-col overflow-y-auto border-r border-sand-200 bg-white px-3 py-5">
      <Brand heading={heading} />
      <div className="mt-6">
        <NavList groups={groups} pathname={pathname} />
      </div>
    </div>
  );
}

/** The top bar's title: the menu item the page is under. */
export function PageTitleBar({ groups }: { groups: NavGroup[] }) {
  return <p className="truncate text-[15px] font-semibold text-ink-900">{titleFor(usePathname(), groups)}</p>;
}

/** Phones and tablets: a menu button that opens the whole menu as a sheet. */
export function MobileMenu({ groups, heading }: { groups: NavGroup[]; heading: string }) {
  const pathname = usePathname();
  const { open, show, hide, ref } = useMobileMenu();

  return (
    <>
      <button
        type="button"
        onClick={show}
        aria-label="Open menu"
        aria-expanded={open}
        className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-xl text-ink-900 hover:bg-sand-50 lg:hidden"
      >
        <Icon name="menu" className="size-6" />
      </button>
      <dialog
        ref={ref}
        onClose={hide}
        aria-label="Menu"
        className="m-0 h-dvh max-h-none w-[min(20rem,100vw)] max-w-none bg-white p-0 backdrop:bg-pine-950/40 lg:hidden"
      >
        <div className="flex h-full flex-col overflow-y-auto px-3 py-4">
          <div className="flex items-center justify-between">
            <Brand heading={heading} />
            <button
              type="button"
              onClick={hide}
              aria-label="Close menu"
              className="flex size-11 items-center justify-center rounded-xl text-ink-900 hover:bg-sand-50"
            >
              <Icon name="x" className="size-5" />
            </button>
          </div>
          <div className="mt-5">
            <NavList groups={groups} pathname={pathname} onNavigate={hide} />
          </div>
        </div>
      </dialog>
    </>
  );
}

/** Sign out, in the top bar. */
export function SignOutButton() {
  const { signOut, pending } = useSignOut();
  return (
    <button
      type="button"
      onClick={() => void signOut()}
      disabled={pending}
      className="inline-flex h-11 items-center gap-2 rounded-full px-3 text-sm font-medium text-ink-500 hover:bg-sand-50 hover:text-ink-900 disabled:cursor-wait disabled:opacity-70"
    >
      <Icon name="logout" className="size-[18px]" />
      <span className="hidden sm:inline">{pending ? "Signing out…" : "Sign out"}</span>
      <span className="sr-only sm:hidden">Sign out</span>
    </button>
  );
}

/**
 * While an admin acts as a company (flow F10): a coloured bar on every
 * screen, "Acting as Dhaka Tea Co · Stop". Everything done now is recorded as
 * the admin, on behalf of the company.
 */
export function ActingAsBar({ name }: { name: string }) {
  const { stop, pending } = useStopActing();
  return (
    <div role="status" className="flex min-h-11 items-center gap-3 bg-pine-900 px-4 text-sm text-white sm:px-6 lg:px-8">
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-lime-400" />
      <p className="min-w-0 flex-1 truncate">
        Acting as <strong className="font-semibold">{name}</strong>
      </p>
      <button
        type="button"
        onClick={() => void stop()}
        disabled={pending}
        className="inline-flex h-9 items-center rounded-full bg-lime-400 px-4 text-[13px] font-semibold text-pine-950 hover:bg-lime-300 disabled:cursor-wait disabled:opacity-80"
      >
        {pending ? "Stopping…" : "Stop"}
      </button>
    </div>
  );
}
