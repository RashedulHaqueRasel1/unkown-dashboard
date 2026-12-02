"use client";

import { ReasonDialog } from "@/components/investors/ReasonDialog";
import { useEntryReverse } from "@/hooks/treasury/useTreasury";
import { ledgerType } from "@/lib/treasury/labels";
import { formatCents } from "@/lib/utils/format";
import { Button } from "@/components/ui";
import type { LedgerEntry } from "@/types/treasury";

/** "Reverse" on a ledger entry made by hand (A123): an opposite entry with a reason; nothing is deleted. */
export function ReverseEntry({ entry }: { entry: LedgerEntry }) {
  const { notice, form } = useEntryReverse(entry.id);
  if (notice) return <span className="text-[13px] text-success-700">Reversed</span>;
  return (
    <>
      <Button tone="quiet" onClick={form.open} className="min-h-9 px-3 text-[13px]">
        Reverse
      </Button>
      <ReasonDialog id={`reverse-${entry.id}`} form={form} title={`Reverse this ${ledgerType(entry.type).toLowerCase()}?`} confirm="Reverse entry" busyLabel="Reversing…" tone="danger">
        <p className="text-sm">
          An opposite entry of {formatCents(entry.amountCents)} is added, pointing back to this one. Nothing is deleted. Use it for a mistake in what was recorded, not for money that really moved.
        </p>
      </ReasonDialog>
    </>
  );
}
