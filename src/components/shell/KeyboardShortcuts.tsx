"use client";

import { useShortcuts } from "@/hooks/ui/useShortcuts";

/** Turns on the console's keyboard shortcuts (plan section 7, rule 5). Renders nothing. */
export function KeyboardShortcuts() {
  useShortcuts();
  return null;
}
