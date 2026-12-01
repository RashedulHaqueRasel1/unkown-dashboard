"use client";

import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils/cn";

/**
 * A one-time code split into single-digit boxes.
 * Typing moves forward, Backspace moves back, arrows move between boxes, and
 * pasting or autofill (autocomplete="one-time-code") fills every box at once.
 */
export function CodeInput({
  id,
  label,
  value,
  onChange,
  length = 6,
  invalid = false,
  disabled = false,
  describedBy,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  length?: number;
  invalid?: boolean;
  disabled?: boolean;
  describedBy?: string;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  const focus = (i: number) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus();

  /** Writes `incoming` digits starting at box `start`, then focuses the next empty box. */
  const fill = (start: number, incoming: string) => {
    const clean = incoming.replace(/\D/g, "");
    if (!clean) return;
    const next = digits.slice();
    for (let k = 0; k < clean.length && start + k < length; k++) next[start + k] = clean[k];
    const joined = next.join("").slice(0, length);
    onChange(joined);
    focus(Math.min(start + clean.length, length - 1));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>, i: number) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const next = digits.slice();
      if (next[i]) {
        next[i] = "";
      } else if (i > 0) {
        next[i - 1] = "";
        focus(i - 1);
      }
      onChange(next.join(""));
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focus(i - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focus(i + 1);
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>, i: number) => {
    e.preventDefault();
    fill(i, e.clipboardData.getData("text"));
  };

  return (
    <div role="group" aria-labelledby={`${id}-label`} aria-describedby={describedBy} className="flex gap-2 sm:gap-2.5">
      <span id={`${id}-label`} className="sr-only">
        {label}
      </span>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          id={i === 0 ? id : undefined}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`${label}, digit ${i + 1} of ${length}`}
          aria-invalid={invalid || undefined}
          disabled={disabled}
          value={d}
          onChange={(e) => {
            const v = e.target.value;
            if (!v) return;
            // Typing over a filled box gives two characters: keep the new one.
            // Autofill or a long paste gives the whole code: spread it from here.
            fill(i, v.length === 2 && d ? v.replace(d, "") || d : v);
          }}
          onKeyDown={(e) => onKeyDown(e, i)}
          onPaste={(e) => onPaste(e, i)}
          onFocus={(e) => e.target.select()}
          className={cn(
            "size-12 min-w-0 flex-1 rounded-xl border bg-surface text-center text-xl font-medium text-ink-900 tabular transition-[border-color,box-shadow] duration-200 sm:size-14 sm:flex-none sm:text-2xl",
            "focus:border-pine-900 focus:shadow-[0_0_0_4px_rgb(200_241_105/0.45)] focus:outline-none",
            invalid ? "border-danger-700" : d ? "border-ink-900/40" : "border-ink-900/15 hover:border-ink-900/30",
            disabled && "cursor-not-allowed border-pine-900/30 bg-sand-50 text-pine-700",
          )}
        />
      ))}
    </div>
  );
}
