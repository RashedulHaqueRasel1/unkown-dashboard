import type { Question } from "@/types/content";

/**
 * Updates and answers (flow F9; A63, A65). Plain text, line breaks kept,
 * published at once. Pure, so it can be tested; the actions check again.
 */

export const UPDATE_TITLE = { min: 3, max: 80 };
export const UPDATE_BODY = { min: 10, max: 5000 };
export const ANSWER_BODY = { min: 10, max: 2000 };

const length = (text: unknown) => (typeof text === "string" ? text.trim().length : 0);

function between(text: unknown, limits: { min: number; max: number }, what: string): string | null {
  const n = length(text);
  if (n < limits.min) return `Write at least ${limits.min} characters for the ${what}.`;
  if (n > limits.max) return `Keep the ${what} under ${limits.max.toLocaleString("en-US")} characters.`;
  return null;
}

/** Field errors for an update (A63): title 3 to 80 characters, body 10 to 5,000. */
export function updateErrors(input: { title: string; body: string }): Record<string, string> {
  const fields: Record<string, string> = {};
  const title = between(input?.title, UPDATE_TITLE, "title");
  const body = between(input?.body, UPDATE_BODY, "update");
  if (title) fields.title = title;
  if (body) fields.body = body;
  return fields;
}

/** An answer's error (A65): 10 to 2,000 characters. */
export const answerError = (body: unknown) => between(body, ANSWER_BODY, "answer");

/** Unanswered for over 48 hours: red in both dashboards (F9). */
export const isLateQuestion = (q: Pick<Question, "answer" | "askedAt">, now: number) => q.answer === null && now - Date.parse(q.askedAt) > 48 * 60 * 60 * 1000;

/** Unanswered first, then oldest first: the order A64 promises, kept when a list is filtered here. */
export function questionOrder(a: Pick<Question, "answer" | "askedAt">, b: Pick<Question, "answer" | "askedAt">): number {
  if ((a.answer === null) !== (b.answer === null)) return a.answer === null ? -1 : 1;
  return Date.parse(a.askedAt) - Date.parse(b.askedAt);
}

/** "12 characters left" under a box, once it gets close. */
export function charactersLeft(text: string, max: number): string | null {
  const left = max - text.trim().length;
  if (left > Math.min(200, max / 5)) return null;
  return left >= 0 ? `${left.toLocaleString("en-US")} characters left` : `${(-left).toLocaleString("en-US")} characters too many`;
}
