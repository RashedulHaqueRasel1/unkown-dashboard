"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ToastMessage } from "@/types/shared";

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

/** How long a toast stays: an error longer, so there is time to read why. */
export const TOAST_MS = { success: 5_000, error: 9_000 } as const;

/** One message in the corner (components/ui/Toast) that hides itself. */
export function useToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), TOAST_MS[toast.tone]);
    return () => clearTimeout(timer);
  }, [toast]);
  return {
    toast,
    show: useCallback((tone: ToastMessage["tone"], text: string) => setToast({ tone, text, id: Date.now() }), []),
    dismiss: useCallback(() => setToast(null), []),
  };
}

/**
 * Brings the first field with an error into view and puts the cursor in it,
 * once the errors have rendered. Returns whether there was one.
 */
export function focusFirstInvalid(root: ParentNode = document) {
  const el = root.querySelector<HTMLElement>('[aria-invalid="true"]');
  if (!el) return false;
  el.scrollIntoView?.({ block: "center", behavior: "smooth" });
  el.focus({ preventScroll: true });
  return true;
}

/** Asks the server for the screen again, without a full page reload. */
export function useRefresh() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return { pending, refresh: () => startTransition(() => router.refresh()) };
}
