/**
 * Single className joiner for the whole app: drops falsy values and joins the
 * rest with a space, so conditionals read as `cn("base", active && "on")`.
 */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}
