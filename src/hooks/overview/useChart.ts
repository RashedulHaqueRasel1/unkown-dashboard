"use client";

import { useCallback, useState } from "react";

/** Chart state for the Overview: which bucket the pointer is on, and which lines are hidden. */

export function useChartHover() {
  const [index, setIndex] = useState<number | null>(null);
  return { index, show: setIndex, hide: useCallback(() => setIndex(null), []) };
}

/** Legend buttons turn a line off and on; the last one shown stays on. */
export function useSeriesToggle<K extends string>(keys: readonly K[]) {
  const [hidden, setHidden] = useState<ReadonlySet<K>>(() => new Set());
  const toggle = useCallback(
    (key: K) =>
      setHidden((before) => {
        const next = new Set(before);
        if (next.has(key)) next.delete(key);
        else if (keys.length - next.size > 1) next.add(key);
        return next;
      }),
    [keys],
  );
  return { shown: keys.filter((k) => !hidden.has(k)), isShown: (key: K) => !hidden.has(key), toggle };
}
