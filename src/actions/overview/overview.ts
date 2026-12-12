"use server";

import { invalid } from "@/lib/api/errors";
import { overview } from "@/lib/api/schemas/overview";
import { ledgerEntry } from "@/lib/api/schemas/treasury";
import { apiWrite, reasonError } from "@/lib/api/write";
import { emptyExpense, expenseErrors, isExpenseCategory, isExpenseSource, toExpense } from "@/lib/overview/expense";
import { parseRange } from "@/lib/overview/range";
import { asText } from "@/lib/utils/validation";
import type { ExpenseInput, Overview, OverviewRange } from "@/types/overview";
import type { ActionResult } from "@/types/shared";
import type { LedgerEntry } from "@/types/treasury";

/** The live Overview: read it again after a live signal or a filter change, and record an expense. */

/** Everything on the Overview for one time filter. */
export async function readOverview(range: OverviewRange): Promise<ActionResult<Overview>> {
  return apiWrite(`/admin/overview?range=${parseRange(range)}`, "GET", undefined, overview);
}

/** Money the platform spent. Takes a fresh code and one key per attempt, so a retry never records it twice. */
export async function recordExpense(input: ExpenseInput, idempotencyKey: string): Promise<ActionResult<LedgerEntry>> {
  const text = asText(input, { amount: "", spentOn: "", reference: "", reason: "" });
  const base = emptyExpense(Date.now());
  const safe: ExpenseInput = {
    ...text,
    category: isExpenseCategory(input?.category) ? input.category : base.category,
    paidFrom: isExpenseSource(input?.paidFrom) ? input.paidFrom : base.paidFrom,
  };
  const fields = expenseErrors(safe, Date.now());
  const why = reasonError(safe.reason);
  if (why) fields.reason = why;
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite("/admin/treasury/expenses", "POST", toExpense(safe), ledgerEntry, { stepUp: true, idempotencyKey });
}
