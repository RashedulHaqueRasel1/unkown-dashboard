"use client";

import { useCompanyNotifications } from "@/hooks/notifications/useCompanyNotifications";
import { Icon } from "@/components/ui";
import { LocalTime } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

/**
 * The company's notification bell: approvals, going live, the daily
 * investment summary, funding closing, cash recorded, payout reminders and
 * debts. In the app only; nothing is emailed.
 */
export function NotificationBell() {
  const bell = useCompanyNotifications(true);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => void bell.toggle()}
        aria-expanded={bell.open}
        aria-haspopup="true"
        aria-label={bell.unread ? `Notifications, ${bell.unread} new` : "Notifications"}
        className="relative flex size-11 items-center justify-center rounded-xl text-ink-700 hover:bg-mist-100"
      >
        <Icon name="bell" className="size-5" />
        {bell.unread > 0 && (
          <span className="absolute top-1.5 right-1.5 flex min-w-5 items-center justify-center rounded-full bg-danger-700 px-1 text-[11px] font-bold text-white">
            {bell.unread > 99 ? "99+" : bell.unread}
          </span>
        )}
      </button>
      {bell.open && (
        <div role="dialog" aria-label="Notifications" className="absolute right-0 z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-mist-200 bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-mist-200 px-4 py-3">
            <p className="text-sm font-semibold text-ink-900">Notifications</p>
            <button type="button" onClick={bell.close} className="text-sm text-ink-500 hover:text-ink-900">
              Close
            </button>
          </div>
          {bell.failed && !bell.loaded ? (
            <p className="px-4 py-6 text-sm text-ink-500">Notifications didn&apos;t load. They&apos;ll try again in a minute.</p>
          ) : bell.items.length === 0 ? (
            <p className="px-4 py-6 text-sm text-ink-500">Nothing yet. You&apos;ll see approvals, investments and payments here.</p>
          ) : (
            <ul className="max-h-96 divide-y divide-mist-100 overflow-y-auto">
              {bell.items.map((n) => (
                <li key={n.id} className={cn("px-4 py-3", !n.readAt && "bg-green-50/50")}>
                  <p className="text-sm font-semibold text-ink-900">{n.title}</p>
                  {n.body && <p className="mt-0.5 text-sm text-ink-700">{n.body}</p>}
                  <p className="mt-1 text-xs text-ink-500">
                    <LocalTime iso={n.createdAt} />
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
