"use client";

import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";

/**
 * State for the design-system pieces in src/components/ui and for small
 * screen-level choices. Components keep no state of their own
 * (docs/structure.md).
 */

/** Something that opens and closes: a menu, a sheet. */
export function useDisclosure(initial = false) {
  const [open, setOpen] = useState(initial);
  return { open, show: () => setOpen(true), hide: () => setOpen(false), toggle: () => setOpen((o) => !o) };
}

/** Keeps a native <dialog> open while `open` is true; showModal gives focus trapping and Esc. */
export function useDialog(open: boolean) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return ref;
}

const noop = () => () => {};

/**
 * False on the server and during hydration, true after. For values only the
 * browser knows, such as the admin's time zone, so the first paint matches the
 * server's HTML.
 */
export function useHydrated() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

/** Asks the server for the screen again, without a full page reload. */
export function useRefresh() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return { pending, refresh: () => startTransition(() => router.refresh()) };
}
