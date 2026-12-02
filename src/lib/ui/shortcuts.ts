/**
 * Keyboard shortcuts on desktop (plan section 7, rule 5): `/` jumps to the
 * search box, `j` and `k` move down and up a list, `a` and `r` press the
 * screen's Approve or Reject button, whose confirm dialog still opens.
 *
 * A screen opts in by marking elements with `data-shortcut`: "search" on its
 * search box, "row" on each row's link, "approve" and "reject" on the buttons.
 */

export type Shortcut = "search" | "next" | "previous" | "approve" | "reject";

const KEYS: Record<string, Shortcut> = { "/": "search", j: "next", k: "previous", a: "approve", r: "reject" };

/** The marker each shortcut looks for. */
export const SHORTCUT_TARGET: Record<Shortcut, string> = {
  search: "search",
  next: "row",
  previous: "row",
  approve: "approve",
  reject: "reject",
};

type Press = { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; repeat?: boolean };
type Target = { tagName: string; isContentEditable?: boolean } | null;

const TYPING = new Set(["INPUT", "TEXTAREA", "SELECT"]);

/** Whether the person is typing somewhere, so a letter is text and not a shortcut. */
export const isTyping = (target: Target) => !!target && (TYPING.has(target.tagName.toUpperCase()) || !!target.isContentEditable);

/**
 * The shortcut a key press asks for, or null: never while typing, with Ctrl,
 * Cmd or Alt held (those belong to the browser), or for a held-down key.
 */
export function shortcutFor(press: Press, target: Target): Shortcut | null {
  if (press.ctrlKey || press.metaKey || press.altKey || press.repeat) return null;
  if (isTyping(target)) return null;
  return KEYS[press.key] ?? null;
}

/**
 * Which row to move to: the next or previous one from `current`, staying at
 * the ends. From nowhere (-1), `j` goes to the first row and `k` to the last.
 */
export function moveTo(current: number, count: number, shortcut: "next" | "previous"): number | null {
  if (count === 0) return null;
  if (current < 0) return shortcut === "next" ? 0 : count - 1;
  return shortcut === "next" ? Math.min(current + 1, count - 1) : Math.max(current - 1, 0);
}
