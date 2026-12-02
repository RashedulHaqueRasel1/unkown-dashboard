import { DataTable, LocalTime, type Column } from "@/components/ui";
import { accountLabel, isReversible, ledgerType } from "@/lib/treasury/labels";
import { formatCents } from "@/lib/utils/format";
import type { LedgerEntry } from "@/types/treasury";
import type { ReactNode } from "react";
import { ReverseEntry } from "./ReverseEntry";

/**
 * Ledger entries (A116), newest first: what moved, from which account to
 * which. Admins who manage the treasury can reverse the ones made by hand.
 */
export function LedgerTable({ entries, empty, canReverse = false }: { entries: LedgerEntry[]; empty: ReactNode; canReverse?: boolean }) {
  // An entry already undone on this page shows no button; the API refuses a second reversal anyway.
  const reversed = new Set(entries.flatMap((e) => (e.reversesId ? [e.reversesId] : [])));
  const columns: Column<LedgerEntry>[] = [
    {
      key: "type",
      header: "Entry",
      cell: (e) => (
        <span className="flex flex-col">
          <span className="font-medium text-ink-900">{ledgerType(e.type)}</span>
          <span className="text-[13px] text-ink-500">
            {accountLabel(e.from)} → {accountLabel(e.to)}
          </span>
        </span>
      ),
    },
    { key: "amount", header: "Amount", cell: (e) => formatCents(e.amountCents), numeric: true },
    {
      key: "details",
      header: "Details",
      cell: (e) => <span className="text-[13px] text-ink-700">{[e.reference, e.note, e.reversesId && `Reverses ${e.reversesId}`].filter(Boolean).join(" · ") || "—"}</span>,
      hideOnPhone: true,
    },
    { key: "by", header: "By", cell: (e) => e.by?.name ?? "System", hideOnPhone: true },
    { key: "when", header: "When", cell: (e) => <LocalTime iso={e.at} />, hideOnPhone: true },
    ...(canReverse ? [{ key: "reverse", header: "", cell: (e: LedgerEntry) => (isReversible(e) && !reversed.has(e.id) ? <ReverseEntry entry={e} /> : null) }] : []),
  ];
  return <DataTable caption="Ledger" columns={columns} rows={entries} rowKey={(e) => e.id} empty={empty} />;
}
