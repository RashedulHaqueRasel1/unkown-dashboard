"use client";

import { useCallback, useState } from "react";
import { answerQuestion, editUpdate, moderateContent, postUpdate } from "@/actions/content/content";
import { useDialogForm } from "@/hooks/shared/useForm";
import type { ContentKind, ProductUpdate, Question } from "@/types/content";

/**
 * Updates, answers and hiding (flow F9). Updates and answers publish at
 * once; only an admin hides. `companyId` is set for an admin who isn't acting
 * as the company.
 */

type UpdateValues = { title: string; body: string };

/** "Write an update", and "Edit" on one already posted (A63). */
export function useUpdates(productId: string, companyId?: string) {
  const [editing, setEditing] = useState<ProductUpdate | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const form = useDialogForm(
    useCallback((v: UpdateValues) => (editing ? editUpdate(productId, editing.id, v, companyId) : postUpdate(productId, v, companyId)), [editing, productId, companyId]),
    { title: "", body: "" },
    {
      onSuccess: useCallback(
        () => setNotice(editing ? "Saved. Investors see it marked “Edited”." : "Published. Investors in this product and people watching it are told."),
        [editing],
      ),
    },
  );
  const { open, setValues } = form;
  return {
    form,
    editing,
    notice,
    startNew: useCallback(() => {
      setEditing(null);
      setNotice(null);
      open();
    }, [open]),
    startEdit: useCallback(
      (u: ProductUpdate) => {
        setEditing(u);
        setNotice(null);
        open();
        setValues({ title: u.title, body: u.body });
      },
      [open, setValues],
    ),
  };
}

/** "Answer", or "Edit answer" (A65). The investor who asked is told; an edit shows "Edited". */
export function useAnswer(companyId?: string) {
  const [question, setQuestion] = useState<Question | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const editing = Boolean(question?.answer);
  const form = useDialogForm(
    useCallback(
      (v: { body: string }) => (question ? answerQuestion(question.id, { body: v.body, edit: editing }, companyId) : Promise.resolve(noItem)),
      [question, editing, companyId],
    ),
    { body: "" },
    { onSuccess: useCallback(() => setNotice(editing ? "Answer saved. Investors see it marked “Edited”." : "Answered. The investor who asked is told."), [editing]) },
  );
  const { open, setValues } = form;
  return {
    form,
    question,
    editing,
    notice,
    start: useCallback(
      (q: Question) => {
        setQuestion(q);
        setNotice(null);
        open();
        if (q.answer) setValues({ body: q.answer.body });
      },
      [open, setValues],
    ),
  };
}

export type ModerationTarget = { kind: ContentKind; id: string; hide: boolean; label: string };

/** An admin hides or shows an update, question or answer (A66), with a reason. */
export function useModeration() {
  const [target, setTarget] = useState<ModerationTarget | null>(null);
  const form = useDialogForm(
    useCallback((v: { reason: string }) => (target ? moderateContent(target.kind, target.id, { hide: target.hide, reason: v.reason }) : Promise.resolve(noItem)), [target]),
    { reason: "" },
  );
  const { open } = form;
  return {
    form,
    target,
    start: useCallback(
      (t: ModerationTarget) => {
        setTarget(t);
        open();
      },
      [open],
    ),
  };
}

const noItem = { ok: false as const, error: { code: "not_found", message: "Choose what to change first." } };
