"use client";

import { useEffect } from "react";
import { SHORTCUT_TARGET, moveTo, shortcutFor, type Shortcut } from "@/lib/ui/shortcuts";

/** Elements the person can see and use: phone cards hidden on desktop and disabled buttons don't count. */
function targets(root: ParentNode, marker: string): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(`[data-shortcut="${marker}"]`)).filter(
    (el) => el.getClientRects().length > 0 && !(el as HTMLButtonElement).disabled,
  );
}

/** Does what a shortcut asks on the page; false when the page has nothing for it. */
export function runShortcut(shortcut: Shortcut, root: ParentNode, active: Element | null): boolean {
  const found = targets(root, SHORTCUT_TARGET[shortcut]);
  if (shortcut === "next" || shortcut === "previous") {
    const at = found.findIndex((el) => el === active || el.contains(active));
    const index = moveTo(at, found.length, shortcut);
    if (index === null) return false;
    found[index].focus();
    found[index].scrollIntoView?.({ block: "nearest" });
    return true;
  }
  // Approve and reject only when the screen has exactly one, so a key never picks between several.
  if ((shortcut === "approve" || shortcut === "reject") && found.length !== 1) return false;
  const [el] = found;
  if (!el) return false;
  if (shortcut === "search") el.focus();
  else el.click();
  return true;
}

/**
 * Listens for the console's keyboard shortcuts (lib/ui/shortcuts). Nothing
 * happens while a dialog is open, so a letter never acts behind it.
 */
export function useShortcuts() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const shortcut = shortcutFor(event, event.target instanceof HTMLElement ? event.target : null);
      if (!shortcut || document.querySelector("dialog[open]")) return;
      const root = document.getElementById("main") ?? document;
      if (runShortcut(shortcut, root, document.activeElement)) event.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
}
