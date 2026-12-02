"use client";

import { useId, type FormEvent, type ReactNode } from "react";
import { useDialog } from "@/hooks/ui/useUi";
import { cn } from "@/lib/utils/cn";
import { Icon } from "./Icon";
import { FormError } from "./FormFields";

/**
 * A confirmation or a short form over the page (plan, section 6, "Pause
 * dialog"). A native <dialog>: focus stays inside and Esc closes it. The
 * title asks the question, the body says what will happen in numbers, and the
 * buttons say what they do: never "Are you sure?" or "OK".
 */
export function Dialog({
  open,
  onClose,
  title,
  children,
  error,
  onSubmit,
  actions,
  wide = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children?: ReactNode;
  error?: string | null;
  /** With onSubmit, the body is a form and Enter submits it. */
  onSubmit?: (e: FormEvent) => void;
  actions: ReactNode;
  wide?: boolean;
}) {
  const ref = useDialog(open);
  // A page can hold several dialogs at once, so each names its own title.
  const titleId = useId();
  const Body = onSubmit ? "form" : "div";

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={titleId}
      className={cn(
        "m-auto w-[calc(100vw-2rem)] rounded-2xl border border-ink-900/10 bg-white p-0 text-ink-700 shadow-lift backdrop:bg-pine-950/40",
        wide ? "max-w-xl" : "max-w-md",
      )}
    >
      <Body onSubmit={onSubmit} noValidate={onSubmit ? true : undefined} className="flex flex-col gap-5 p-6">
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="text-lg font-semibold">
            {title}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="-mt-2 -mr-2 flex size-11 shrink-0 items-center justify-center rounded-xl text-ink-500 hover:bg-sand-50 hover:text-ink-900">
            <Icon name="x" className="size-5" />
          </button>
        </div>
        {error && <FormError>{error}</FormError>}
        {children}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{actions}</div>
      </Body>
    </dialog>
  );
}
