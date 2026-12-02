"use client";

import type { ReactNode } from "react";
import { ReasonDialog } from "@/components/investors/ReasonDialog";
import { useWithdrawalBatch } from "@/hooks/money/useWithdrawals";
import { BATCH_MAX } from "@/lib/money/form";
import { canApproveInBatch, reviewStatus, withdrawalWaitTone } from "@/lib/money/labels";
import { formatCents, waitingFor } from "@/lib/utils/format";
import { Button, DataTable, Field, LocalTime, Notice, StatusBadge, TextInput, errorProps, type Column } from "@/components/ui";
import type { WithdrawalAdmin } from "@/types/money";

/**
 * The withdrawals list (flow F13, A87). On the waiting tab, ones without any
 * warning can be chosen and approved together with one code (A90); the rest
 * are opened and decided one by one.
 */
export function WithdrawalQueue({ rows, now, waiting, canApprove, empty }: { rows: WithdrawalAdmin[]; now: number; waiting: boolean; canApprove: boolean; empty: ReactNode }) {
  const batchable = waiting && canApprove;
  const eligible = batchable ? rows.filter(canApproveInBatch).map((w) => ({ id: w.id, amountCents: w.quote.amountCents })) : [];
  const b = useWithdrawalBatch(eligible);

  const columns: Column<WithdrawalAdmin>[] = [
    {
      key: "investor",
      header: "Investor",
      cell: (w) => (
        <span className="flex flex-col">
          <span className="font-medium text-ink-900">{w.investor.name}</span>
          {w.flags.length > 0 && (
            <span className={w.flags.some((f) => f.level === "alert") ? "text-[13px] font-medium text-danger-700" : "text-[13px] font-medium text-caution-700"}>
              {w.flags.length === 1 ? w.flags[0].message : `${w.flags[0].message} +${w.flags.length - 1} more`}
            </span>
          )}
        </span>
      ),
    },
    { key: "amount", header: "Amount", cell: (w) => formatCents(w.quote.amountCents), numeric: true },
    { key: "coin", header: "Coin", cell: (w) => `${w.address.asset} · ${w.address.network}`, hideOnPhone: true },
    {
      key: "status",
      header: waiting ? "Waiting" : "Status",
      cell: (w) =>
        w.reviewStatus === "awaiting_review" ? (
          <StatusBadge tone={withdrawalWaitTone(w.createdAt, now)}>{waitingFor(w.createdAt, now)}</StatusBadge>
        ) : (
          <StatusBadge tone={reviewStatus(w.reviewStatus).tone}>{reviewStatus(w.reviewStatus).label}</StatusBadge>
        ),
    },
    { key: "when", header: "Asked", cell: (w) => <LocalTime iso={w.createdAt} />, hideOnPhone: true },
    ...(batchable
      ? [
          {
            key: "choose",
            header: "Choose",
            cell: (w: WithdrawalAdmin) =>
              canApproveInBatch(w) ? (
                <span className="relative z-10 inline-flex min-h-11 items-center">
                  <input
                    type="checkbox"
                    aria-label={`Choose ${w.investor.name}'s ${formatCents(w.quote.amountCents)} withdrawal`}
                    checked={b.isSelected(w.id)}
                    onChange={() => b.toggle(w.id)}
                    className="size-5 accent-pine-900"
                  />
                </span>
              ) : (
                <StatusBadge tone={w.flags.some((f) => f.level === "alert") ? "danger" : "caution"}>Open it</StatusBadge>
              ),
          },
        ]
      : []),
  ];

  return (
    <div className="flex flex-col gap-4">
      {b.notice && <Notice tone="success">{b.notice}</Notice>}
      {batchable && eligible.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-ink-900/10 bg-sand-50 px-4 py-3">
          <p className="text-sm text-ink-700">
            {b.selected.length
              ? `${b.selected.length} chosen · ${formatCents(b.totalCents)}`
              : `${eligible.length} without warnings can be approved together${eligible.length > BATCH_MAX ? `, ${BATCH_MAX} at a time` : ""}.`}
          </p>
          <div className="ml-auto flex flex-wrap gap-2">
            <Button tone="quiet" onClick={b.toggleAll} className="min-h-11">
              {b.allChosen ? "Clear choice" : "Choose all without warnings"}
            </Button>
            <Button tone="primary" onClick={b.open} disabled={!b.selected.length} className="min-h-11">
              {b.selected.length ? `Approve ${b.selected.length} selected` : "Approve selected"}
            </Button>
          </div>
        </div>
      )}
      <DataTable caption="Withdrawals" columns={columns} rows={rows} rowKey={(w) => w.id} href={(w) => `/withdrawals/${encodeURIComponent(w.id)}`} empty={empty} />

      <ReasonDialog
        id="batch"
        form={b}
        title={`Approve ${b.selected.length} ${b.selected.length === 1 ? "withdrawal" : "withdrawals"}, ${formatCents(b.totalCents)} in all?`}
        confirm={`Approve ${b.selected.length}`}
        busyLabel="Approving…"
        reasonLabel="Note (optional)"
        reasonHint="Staff only. Goes in the audit log."
      >
        <p className="text-sm">
          Each is sent to the investor&apos;s address. None of these has a warning. If one is decided by someone else first, or turns out to need a closer look, it&apos;s left out and listed after.
        </p>
        <Field id="batch-confirm" label={`Type ${formatCents(b.totalCents)} to confirm`} error={b.fieldErrors.confirm}>
          <TextInput id="batch-confirm" inputMode="decimal" autoComplete="off" value={b.values.confirm} onChange={(e) => b.setValue("confirm", e.target.value)} className="tabular" {...errorProps("batch-confirm", b.fieldErrors.confirm)} />
        </Field>
      </ReasonDialog>
    </div>
  );
}
