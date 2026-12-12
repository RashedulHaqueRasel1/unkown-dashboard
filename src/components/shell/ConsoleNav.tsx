"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMobileMenu } from "@/hooks/shell/useMobileMenu";
import { useSignOut } from "@/hooks/auth/useSignOut";
import { useStopActing } from "@/hooks/shell/useActing";
import { CONSOLE_HOME, isNavActive, titleFor, type NavGroup } from "@/lib/navigation/console";
import { cn } from "@/lib/utils/cn";
import { Icon, Logo } from "@/components/ui";
import { InboxCount } from "@/components/dashboard/InboxCount";

/*
 * The parts of the shell that depend on the current path or open a menu.
 * Desktop (lg and up) gets the navy side menu; phones and tablets get a menu
 * button in the top bar that opens the same menu as a sheet.
 */

function Brand({ caption }: { caption: string }) {
  return (
    <Link href={CONSOLE_HOME} className="flex flex-col gap-2 rounded-xl px-3 py-1" aria-label={`Unisonex, ${caption}: dashboard`}>
      <Logo tone="white" className="h-8 w-auto self-start" priority />
      <span className="label-caps truncate text-navy-200">{caption}</span>
    </Link>
  );
}

function NavList({ groups, pathname, onNavigate }: { groups: NavGroup[]; pathname: string | null; onNavigate?: () => void }) {
  return (
    <nav aria-label="Main" className="flex flex-col gap-6">
      {groups.map((group, i) => (
        <div key={group.label ?? i}>
          {group.label && <p className="label-caps px-3 pb-2 text-navy-300">{group.label}</p>}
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
                      "group relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition-colors lg:min-h-10",
                      active ? "bg-navy-800 font-semibold text-white" : "text-navy-100 hover:bg-navy-800/60 hover:text-white",
                    )}
                  >
                    {active && <span aria-hidden="true" className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-green-500" />}
                    <Icon
                      name={item.icon}
                      className={cn("size-[18px] shrink-0", active ? "text-green-400" : "text-navy-300 group-hover:text-white")}
                      strokeWidth={active ? 2 : 1.7}
                    />
                    {item.label}
                    {item.href === "/inbox" && <InboxCount />}
                    {item.href === "/identity-checks" && <InboxCount kind="kyc" />}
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

/** The foot of the menu: the brand line, quietly. */
function MenuFoot() {
  return (
    <div className="mt-auto flex items-center gap-2.5 border-t border-navy-700 px-3 pt-4 text-xs text-navy-300">
      <Logo variant="mark" tone="white" className="size-4" />
      <span>Build Future Together</span>
    </div>
  );
}

/** Desktop: the menu in a navy column on the left. */
export function SideNav({ groups, caption }: { groups: NavGroup[]; caption: string }) {
  const pathname = usePathname();
  return (
    <div className="sticky top-0 flex h-dvh flex-col gap-8 overflow-y-auto bg-navy-900 px-3 py-6">
      <Brand caption={caption} />
      <NavList groups={groups} pathname={pathname} />
      <MenuFoot />
    </div>
  );
}

/** The top bar's title: the menu item the page is under. */
export function PageTitleBar({ groups }: { groups: NavGroup[] }) {
  return <p className="truncate font-heading text-base font-bold tracking-[-0.01em] text-ink-900">{titleFor(usePathname(), groups)}</p>;
}

/** Phones and tablets: a menu button that opens the whole menu as a sheet. */
export function MobileMenu({ groups, caption }: { groups: NavGroup[]; caption: string }) {
  const pathname = usePathname();
  const { open, show, hide, ref } = useMobileMenu();

  return (
    <>
      <button
        type="button"
        onClick={show}
        aria-label="Open menu"
        aria-expanded={open}
        className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-xl text-ink-900 hover:bg-mist-100 lg:hidden"
      >
        <Icon name="menu" className="size-6" />
      </button>
      <dialog
        ref={ref}
        onClose={hide}
        aria-label="Menu"
        className="m-0 h-dvh max-h-none w-[min(18rem,100vw)] max-w-none bg-navy-900 p-0 backdrop:bg-navy-950/50 lg:hidden"
      >
        <div className="flex h-full flex-col gap-6 overflow-y-auto px-3 py-5">
          <div className="flex items-start justify-between">
            <Brand caption={caption} />
            <button
              type="button"
              onClick={hide}
              aria-label="Close menu"
              className="flex size-11 items-center justify-center rounded-xl text-white hover:bg-navy-800"
            >
              <Icon name="x" className="size-5" />
            </button>
          </div>
          <NavList groups={groups} pathname={pathname} onNavigate={hide} />
          <MenuFoot />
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
      className="inline-flex h-10 items-center gap-2 rounded-xl border border-mist-200 px-3 text-sm font-medium text-ink-700 hover:border-mist-300 hover:bg-mist-50 hover:text-ink-900 disabled:cursor-wait disabled:opacity-70"
    >
      <Icon name="logout" className="size-[18px]" />
      <span className="hidden sm:inline">{pending ? "Signing out…" : "Sign out"}</span>
      <span className="sr-only sm:hidden">Sign out</span>
    </button>
  );
}

/**
 * While an admin acts as a company (flow F10): a green bar on every screen,
 * "Acting as Dhaka Tea Co · Stop". Everything done now is recorded as the
 * admin, on behalf of the company.
 */
export function ActingAsBar({ name }: { name: string }) {
  const { stop, pending } = useStopActing();
  return (
    <div role="status" className="flex min-h-11 items-center gap-3 bg-green-700 px-4 text-sm text-white sm:px-6 lg:px-8">
      <Icon name="building" className="size-4 shrink-0" />
      <p className="min-w-0 flex-1 truncate">
        Acting as <strong className="font-semibold">{name}</strong>. Everything you do is recorded as you, for them.
      </p>
      <button
        type="button"
        onClick={() => void stop()}
        disabled={pending}
        className="inline-flex h-8 items-center rounded-lg bg-white px-3.5 text-[13px] font-semibold text-green-800 hover:bg-green-50 disabled:cursor-wait disabled:opacity-80"
      >
        {pending ? "Stopping…" : "Stop acting"}
      </button>
    </div>
  );
}
