import type { ComponentProps } from "react";
import { ZONE_NAME, ZONE_OFFSET } from "@/lib/utils/time";
import { TextInput } from "./FormFields";

type Props = Omit<ComponentProps<"input">, "value" | "onChange" | "type"> & {
  /** "2026-12-09T03:27" in Bangladesh time: what forms keep (lib/utils/time converts it for the API). */
  value: string;
  onChange: (value: string) => void;
};

/** A date and time typed in Bangladesh time, with the zone said under it. */
export function DateTimeInput({ value, onChange, ...props }: Props) {
  return (
    <>
      <TextInput {...props} type="datetime-local" value={value} onChange={(e) => onChange(e.target.value)} />
      <p className="mt-1 text-[12px] text-ink-500">
        {ZONE_NAME} ({ZONE_OFFSET})
      </p>
    </>
  );
}
