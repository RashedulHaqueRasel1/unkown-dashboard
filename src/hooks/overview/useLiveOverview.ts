"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { readOverview } from "@/actions/overview/overview";
import type { LiveMode, Overview, OverviewRange } from "@/types/overview";

/**
 * Keeps the Overview live without a refresh:
 *
 * - listens to the staff stream (/api/live). Every change on the platform (an
 *   investment, a deposit, a payout, an admin's action) sends a signal, and
 *   the figures are read again within a second. Signals that arrive together
 *   make one read.
 * - reads again every REFRESH_MS (10 seconds) anyway, so every figure stays
 *   fresh and rolling windows such as "last 4 hours" keep sliding. When the
 *   stream is down this is the polling, and the stream is tried again.
 * - pauses while the tab is hidden and catches up when it shows again.
 * - switching the filter is instant for a filter seen before (its last answer
 *   shows at once and is refreshed behind it); a new one keeps the old
 *   figures on screen, dimmed, until it lands. The address keeps `?range=`.
 */

/** How long to wait after a signal before reading, so a burst makes one read. */
export const SIGNAL_DEBOUNCE_MS = 700;
/** Read again every 10 seconds even with no signal, so every figure and rolling window stays fresh. */
export const REFRESH_MS = 10_000;
/** Try the stream again after it was refused. */
export const RECONNECT_MS = 30_000;

export function useLiveOverview(initial: Overview | null, initialRange: OverviewRange, start: number) {
  const [range, setRangeState] = useState<OverviewRange>(initialRange);
  const [data, setData] = useState<Overview | null>(initial);
  const [error, setError] = useState<string | null>(null);
  const [switching, setSwitching] = useState(false);
  const [mode, setMode] = useState<LiveMode>("connecting");
  const [updatedAt, setUpdatedAt] = useState<number | null>(initial ? start : null);

  const seen = useRef(new Map<OverviewRange, Overview>(initial ? [[initialRange, initial]] : []));
  const current = useRef(range);
  const reading = useRef(false);
  const again = useRef(false);
  const dirty = useRef(false);

  /** One read at a time; a signal or a filter change during a read makes one more read after it. */
  const load = useCallback(async () => {
    if (document.visibilityState === "hidden") {
      dirty.current = true;
      return;
    }
    if (reading.current) {
      again.current = true;
      return;
    }
    reading.current = true;
    try {
      do {
        again.current = false;
        const asked = current.current;
        const res = await readOverview(asked);
        // The filter changed while reading: this answer is for the old one.
        if (current.current !== asked) continue;
        if (res.ok) {
          seen.current.set(asked, res.data);
          setData(res.data);
          setError(null);
          setUpdatedAt(Date.now());
        } else {
          setError(res.error.message);
        }
        setSwitching(false);
      } while (again.current);
    } finally {
      reading.current = false;
    }
  }, []);

  const setRange = useCallback(
    (next: OverviewRange) => {
      if (next === current.current) return;
      current.current = next;
      setRangeState(next);
      const known = seen.current.get(next);
      if (known) setData(known);
      setSwitching(!known);
      const url = new URL(window.location.href);
      url.searchParams.set("range", next);
      window.history.replaceState(window.history.state, "", url);
      void load();
    },
    [load],
  );

  useEffect(() => {
    let closed = false;
    let source: EventSource | null = null;
    let debounce = 0;
    let retry = 0;

    const signal = () => {
      // Other filters' answers are now old: forget them so a switch reads fresh.
      for (const key of seen.current.keys()) if (key !== current.current) seen.current.delete(key);
      window.clearTimeout(debounce);
      debounce = window.setTimeout(() => void load(), SIGNAL_DEBOUNCE_MS);
    };

    const startPolling = () => {
      setMode("polling");
      window.clearTimeout(retry);
      retry = window.setTimeout(connect, RECONNECT_MS);
    };

    function connect() {
      if (closed) return;
      if (typeof EventSource === "undefined") return startPolling();
      source?.close();
      source = new EventSource("/api/live");
      source.onopen = () => {
        if (closed) return;
        setMode("live");
      };
      source.addEventListener("change", signal);
      source.onerror = () => {
        // The browser retries a dropped stream by itself; a refused one is closed.
        if (source?.readyState === EventSource.CLOSED) {
          source.close();
          source = null;
          startPolling();
        }
      };
    }

    connect();
    const refresh = window.setInterval(() => void load(), REFRESH_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible" && dirty.current) {
        dirty.current = false;
        void load();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    if (!initial) void load();

    return () => {
      closed = true;
      source?.close();
      window.clearTimeout(debounce);
      window.clearTimeout(retry);
      window.clearInterval(refresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
    // The stream lives as long as the screen; `initial` only matters on the first render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  return { range, setRange, data, error, switching, mode, updatedAt, reload: useCallback(() => void load(), [load]) };
}
