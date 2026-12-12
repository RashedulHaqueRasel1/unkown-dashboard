import { errors } from "@/lib/api/errors";
import type { ApiError } from "@/types/shared";

/**
 * When a server action or a page refresh throws instead of answering.
 *
 * The usual case is a page whose code no longer matches the server: a new
 * build went live, or the dev server rebuilt while the page stayed open.
 * React then can't read the server's answer (for example "Cannot read
 * properties of null (reading 'enqueueModel')") or can't find the action.
 * Only loading the page again fixes that, so it is reloaded once.
 */
const STALE = [/enqueueModel/, /Failed to find Server Action/i, /ChunkLoadError/, /Loading (CSS )?chunk [\w-]+ failed/i, /Connection closed/i];

const textOf = (e: unknown) => (e instanceof Error ? `${e.name}: ${e.message}` : String(e));

/** The page is out of date with the server: only a reload helps. */
export const isStalePage = (e: unknown) => STALE.some((r) => r.test(textOf(e)));

/** Thrown before the request left the browser (offline, blocked). */
const isOffline = (e: unknown) => e instanceof TypeError && /failed to fetch|networkerror|load failed/i.test(e.message);

/** What the screen says instead of crashing. The action may have gone through on the server, so it says to check first. */
export function thrownError(e: unknown): ApiError {
  if (isStalePage(e)) {
    return { code: "stale_page", message: "This page was out of date, so it's reloading. Check whether it went through before trying again.", status: 0 };
  }
  if (isOffline(e)) return errors.network();
  return { code: "action_failed", message: "Something went wrong. Reload the page and check whether it went through before trying again.", status: 0 };
}

const RELOAD_KEY = "stale-page-reloaded-at";
/** Never reload again within this long: a page that keeps failing shows its error instead of looping. */
export const RELOAD_GAP_MS = 60_000;

/** Loads the page again, at most once a minute. True when it reloads. */
export function reloadOnce(now = Date.now(), reload: () => void = () => window.location.reload()): boolean {
  try {
    const last = Number(window.sessionStorage.getItem(RELOAD_KEY));
    if (last && now - last < RELOAD_GAP_MS) return false;
    window.sessionStorage.setItem(RELOAD_KEY, String(now));
  } catch {
    return false;
  }
  reload();
  return true;
}
