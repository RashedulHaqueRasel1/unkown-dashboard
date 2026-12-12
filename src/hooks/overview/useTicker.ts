"use client";

import { useEffect, useRef, useState } from "react";
import { easeOut } from "@/lib/overview/format";

/** The Overview's moving parts: a clock for countdowns and numbers that count up to their new value. */

/**
 * The time now, ticking every `everyMs` while the tab shows, for countdowns
 * and "updated 3s ago". Starts at `start` (the server's time) so the first
 * render matches the server's HTML.
 */
export function useNow(start: number, everyMs = 1000) {
  const [now, setNow] = useState(start);
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "hidden") setNow(Date.now());
    }, everyMs);
    return () => window.clearInterval(timer);
  }, [everyMs]);
  return now;
}

/** How long a count-up runs. */
export const COUNT_MS = 900;

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

/**
 * A number that counts from its last value to `value` (from zero the first
 * time). With reduced motion it jumps straight there. `rising` says which way
 * the last change went, for a green or red flash; null when it didn't move.
 */
export function useCountUp(value: number, durationMs = COUNT_MS) {
  // Server and browser both start at zero, so the first render matches; the effect takes it from there.
  const [shown, setShown] = useState(0);
  const [rising, setRising] = useState<boolean | null>(null);
  const from = useRef(0);
  const first = useRef(true);

  useEffect(() => {
    const start = from.current;
    if (!first.current && start !== value) setRising(value > start);
    first.current = false;
    if (start === value) return;
    if (reducedMotion() || durationMs <= 0) {
      from.current = value;
      setShown(value);
      return;
    }
    let frame = 0;
    const began = performance.now();
    const step = (t: number) => {
      const p = easeOut((t - began) / durationMs);
      const next = start + (value - start) * p;
      from.current = next;
      setShown(next);
      if (p < 1) frame = requestAnimationFrame(step);
      else from.current = value;
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, durationMs]);

  useEffect(() => {
    if (rising === null) return;
    const timer = window.setTimeout(() => setRising(null), 1600);
    return () => window.clearTimeout(timer);
  }, [rising]);

  return { shown: Math.round(shown), rising };
}
