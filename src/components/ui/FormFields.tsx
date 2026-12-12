import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils/cn";

/** Shared input styling: quiet at rest, a navy border and soft green halo on focus. */
export const inputClass =
  "h-12 w-full rounded-xl border border-mist-300 bg-surface px-4 text-base text-ink-900 transition-[border-color,box-shadow] duration-200 placeholder:text-ink-400 hover:border-navy-300 focus:border-navy-900 focus:shadow-[0_0_0_4px_rgb(16_163_127/0.18)] focus:outline-none aria-invalid:border-danger-700";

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

export function TextArea({ className, rows = 4, ...props }: ComponentProps<"textarea">) {
  return <textarea rows={rows} className={cn(inputClass, "h-auto min-h-24 py-3 leading-relaxed", className)} {...props} />;
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <select className={cn(inputClass, "appearance-none bg-[length:16px] bg-[right_1rem_center] bg-no-repeat pr-10", selectArrow, className)} {...props}>
      {children}
    </select>
  );
}

const selectArrow =
  "bg-[url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2359665f' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")]";

/** A checkbox with its label to the right, at least 44px tall to tap. */
export function Checkbox({ label, hint, className, ...props }: ComponentProps<"input"> & { label: ReactNode; hint?: ReactNode }) {
  return (
    <label className={cn("flex min-h-11 cursor-pointer items-start gap-3 py-2 text-sm text-ink-700", className)}>
      <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-navy-900" {...props} />
      <span>
        <span className="text-ink-900">{label}</span>
        {hint && <span className="mt-0.5 block text-xs text-ink-500">{hint}</span>}
      </span>
    </label>
  );
}

export function SubmitButton({ busy, busyLabel, children }: { busy: boolean; busyLabel: string; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-navy-900 px-6 text-[15px] font-semibold text-white transition-colors shadow-sm hover:bg-navy-800 disabled:cursor-wait disabled:opacity-80"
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
