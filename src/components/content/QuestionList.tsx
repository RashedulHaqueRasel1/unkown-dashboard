"use client";

import Link from "next/link";
import { useAnswer, useModeration } from "@/hooks/content/useContent";
import { ANSWER_BODY, charactersLeft, isLateQuestion } from "@/lib/content/form";
import { waitingFor } from "@/lib/utils/format";
import { Button, Dialog, EmptyState, Field, LocalTime, Notice, StatusBadge, TextArea, errorProps } from "@/components/ui";
import { ModerationDialog } from "./ModerationDialog";
import type { Question } from "@/types/content";

/**
 * Investors' questions (flow F9), unanswered first: answer (published at
 * once, the investor is told), edit an answer ("Edited"), and, for an admin,
 * hide a question or an answer. Over 48 hours without an answer shows red.
 */
export function QuestionList({
  questions,
  canAnswer,
  canModerate,
  companyId,
  now,
  showProduct = false,
  emptyText,
}: {
  questions: Question[];
  canAnswer: boolean;
  canModerate: boolean;
  companyId?: string;
  now: number;
  /** On the Questions page across products: link each to its product. */
  showProduct?: boolean;
  emptyText: string;
}) {
  const a = useAnswer(companyId);
  const m = useModeration();
  const form = a.form;

  if (questions.length === 0) {
    return (
      <div className="rounded-2xl border border-ink-900/10">
        <EmptyState icon="quote" title="No questions">
          {emptyText}
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {a.notice && <Notice tone="success">{a.notice}</Notice>}
      <ul className="divide-y divide-ink-900/10 border-y border-ink-900/10">
        {questions.map((q) => {
          const late = isLateQuestion(q, now);
          return (
            <li key={q.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 text-sm">
                <p className="flex flex-wrap items-center gap-2 text-ink-500">
                  <span>
                    {q.askedBy} · <LocalTime iso={q.askedAt} />
                  </span>
                  {showProduct && (
                    <Link href={`/products/${encodeURIComponent(q.productId)}?tab=questions`} className="underline underline-offset-2">
                      {q.productName ?? "Open the product"}
                    </Link>
                  )}
                  {q.answer === null && <StatusBadge tone={late ? "danger" : "caution"}>{late ? `Waiting ${waitingFor(q.askedAt, now)}` : "Waiting for an answer"}</StatusBadge>}
                  {q.hidden && <StatusBadge tone="danger">Hidden</StatusBadge>}
                </p>
                <p className="mt-1 whitespace-pre-line font-medium text-ink-900">{q.body}</p>
                {q.answer && (
                  <div className="mt-3 border-l-2 border-pine-700/30 pl-3">
                    <p className="text-ink-500">
                      {q.answer.by ? `${q.answer.by.name}${q.answer.by.onBehalfOf ? ` for ${q.answer.by.onBehalfOf.name}` : ""} · ` : ""}
                      <LocalTime iso={q.answer.answeredAt} />
                      {q.answer.editedAt && " · Edited"}
                      {q.answer.hidden && " · Hidden"}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-ink-700">{q.answer.body}</p>
                  </div>
                )}
              </div>
              <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
                {canAnswer && (
                  <Button tone={q.answer ? "secondary" : "primary"} onClick={() => a.start(q)}>
                    {q.answer ? "Edit answer" : "Answer"}
                  </Button>
                )}
                {canModerate && (
                  <Button tone="quiet" onClick={() => m.start({ kind: "question", id: q.id, hide: !q.hidden, label: "this question" })}>
                    {q.hidden ? "Show question" : "Hide question"}
                  </Button>
                )}
                {canModerate && q.answer && (
                  <Button tone="quiet" onClick={() => m.start({ kind: "answer", id: q.id, hide: !q.answer?.hidden, label: "this answer" })}>
                    {q.answer.hidden ? "Show answer" : "Hide answer"}
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <Dialog
        open={form.isOpen}
        onClose={form.close}
        wide
        title={a.editing ? "Edit your answer" : "Answer the question"}
        error={form.error}
        onSubmit={form.submit}
        actions={
          <>
            <Button onClick={form.close}>Cancel</Button>
            <Button type="submit" tone="primary" busy={form.pending} busyLabel={a.editing ? "Saving…" : "Publishing…"}>
              {a.editing ? "Save answer" : "Publish answer"}
            </Button>
          </>
        }
      >
        {a.question && <p className="rounded-xl border border-ink-900/10 bg-sand-50 px-4 py-3 text-sm whitespace-pre-line">“{a.question.body}”</p>}
        <p className="text-sm">{a.editing ? "Investors see the new answer marked “Edited”." : "It's published at once, and the investor who asked is told."}</p>
        <Field id="answer-body" label="Answer" hint={charactersLeft(form.values.body, ANSWER_BODY.max) ?? "Plain text. Line breaks are kept."} error={form.fieldErrors.body}>
          <TextArea id="answer-body" rows={6} value={form.values.body} onChange={(e) => form.setValue("body", e.target.value)} {...errorProps("answer-body", form.fieldErrors.body)} />
        </Field>
      </Dialog>

      <ModerationDialog moderation={m} />
    </div>
  );
}
