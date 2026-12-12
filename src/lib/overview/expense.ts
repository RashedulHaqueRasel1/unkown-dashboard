import { isCalendarDate } from "@/lib/api/decode";
import { parseDollarsToCents } from "@/lib/utils/format";
import { zoneDay } from "@/lib/utils/time";
import type { Expense, ExpenseCategory, ExpenseInput, ExpenseSource } from "@/types/overview";

/** "Add expense": money the platform spent (servers, salaries, marketing…). Pure checks; the action checks again. */

export const EXPENSE_CATEGORIES: Record<ExpenseCategory, string> = {
  servers: "Servers and software",
  salaries: "Salaries",
  marketing: "Marketing",
  legal: "Legal and licences",
  bank_and_network_fees: "Bank and network fees",
  office: "Office",
  other: "Other",
};

export const EXPENSE_SOURCES: Record<ExpenseSource, string> = {
  platform_revenue: "Platform revenue (fees earned)",
  reserve_fund: "Reserve fund",
};

export const isExpenseCategory = (v: unknown): v is ExpenseCategory => typeof v === "string" && v in EXPENSE_CATEGORIES;
export const isExpenseSource = (v: unknown): v is ExpenseSource => typeof v === "string" && v in EXPENSE_SOURCES;

/** A category's words, or the code made readable when the API sends a new one. */
export const categoryLabel = (code: string) => (isExpenseCategory(code) ? EXPENSE_CATEGORIES[code] : code.replace(/_/g, " "));

export const emptyExpense = (now: number): ExpenseInput => ({
  amount: "",
  category: "servers",
  paidFrom: "platform_revenue",
  spentOn: zoneDay(now),
  reference: "",
  reason: "",
});

export function expenseErrors(input: ExpenseInput, now: number): Record<string, string> {
  const errors: Record<string, string> = {};
  const cents = parseDollarsToCents(input.amount);
  if (cents === null || cents <= 0) errors.amount = "Write an amount in dollars, like 250.";
  if (!isExpenseCategory(input.category)) errors.category = "Choose a category.";
  if (!isExpenseSource(input.paidFrom)) errors.paidFrom = "Choose where the money came from.";
  if (!isCalendarDate(input.spentOn)) errors.spentOn = "Choose the day it was paid.";
  else if (input.spentOn > zoneDay(now)) errors.spentOn = "This date is in the future.";
  if (input.reference.trim().length > 200) errors.reference = "Keep the reference under 200 characters.";
  return errors;
}

/** The day as midday in Bangladesh, so it never slips to the day before in UTC. */
export const toExpense = (input: ExpenseInput): Expense => ({
  amountCents: parseDollarsToCents(input.amount) ?? 0,
  category: input.category,
  paidFrom: input.paidFrom,
  spentAt: new Date(Date.parse(`${input.spentOn}T12:00:00+06:00`)).toISOString(),
  reference: input.reference.trim() || null,
  reason: input.reason.trim(),
});
