import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

/** Shared input styling: quiet at rest, a pine border and soft lime halo on focus. */
export const inputClass =
  "h-12 w-full rounded-xl border border-ink-900/15 bg-surface px-4 text-base text-ink-900 transition-[border-color,box-shadow] duration-200 placeholder:text-ink-400 hover:border-ink-900/30 focus:border-pine-900 focus:shadow-[0_0_0_4px_rgb(200_241_105/0.45)] focus:outline-none aria-invalid:border-danger-700";

export function Field({
  id,
  label,
  hint,
  aside,
  error,
  children,
  className,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  aside?: ReactNode;
  /** Shown under the field as `${id}-error`; point the input's aria-describedby at it (see errorProps). */
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-medium text-ink-900">
          {label}
        </label>
        {aside}
      </div>
      <div className="relative mt-2">{children}</div>
      {hint && <p className="mt-2 text-xs text-ink-500">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="mt-2 text-[13px] font-medium text-danger-700">
          {error}
        </p>
      )}
    </div>
  );
}

export function TextInput({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(inputClass, className)} {...props} />;
}

export function SubmitButton({ busy, busyLabel, children }: { busy: boolean; busyLabel: string; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-pine-900 px-6 text-[15px] font-semibold text-white transition-colors hover:bg-pine-700 disabled:cursor-wait disabled:opacity-80"
    >
      {busy ? (
        <>
          <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
          {busyLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function FormError({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-xl border border-danger-700/20 bg-danger-50 px-4 py-3 text-sm text-danger-700">
      {children}
    </p>
  );
}

/** Props that tie an input to its Field error, so screen readers read the message with the field. */
export function errorProps(id: string, error: string | undefined) {
  return error ? { "aria-invalid": true as const, "aria-describedby": `${id}-error` } : {};
}
