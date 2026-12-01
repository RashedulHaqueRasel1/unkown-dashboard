"use client";

import { useDialog, useDisclosure } from "@/hooks/ui/useUi";

/**
 * The menu on phones and tablets: a full-height sheet from a button in the
 * top bar. A native <dialog>, so focus stays inside and Esc closes it; tapping
 * a link closes it too.
 */
export function useMobileMenu() {
  const { open, show, hide } = useDisclosure();
  const ref = useDialog(open);
  return { open, show, hide, ref };
}
