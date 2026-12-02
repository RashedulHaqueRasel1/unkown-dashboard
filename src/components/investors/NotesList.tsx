"use client";

import { useNotes } from "@/hooks/investors/useInvestor";
import { Button, EmptyState, Field, FormError, LocalTime, Panel, TextArea, errorProps } from "@/components/ui";
import type { Note } from "@/types/investors";

/** Notes admins leave for each other (A74). Investors never see them. */
export function NotesList({ investorId, notes, canWrite }: { investorId: string; notes: Note[]; canWrite: boolean }) {
  const form = useNotes(investorId);

  return (
    <Panel title="Notes">
      <p className="text-sm text-ink-500">For admins only. The investor never sees these.</p>
      {canWrite && (
        <form onSubmit={form.submit} className="mt-4 flex flex-col gap-3">
          <Field id="note-body" label="New note" error={form.fieldErrors.body}>
            <TextArea id="note-body" rows={3} value={form.values.body} onChange={(e) => form.setValue("body", e.target.value)} {...errorProps("note-body", form.fieldErrors.body)} />
          </Field>
          {form.error && <FormError>{form.error}</FormError>}
          <div>
            <Button type="submit" tone="primary" busy={form.pending} busyLabel="Adding…">
              Add note
            </Button>
          </div>
        </form>
      )}
      {notes.length ? (
        <ul className="mt-5 divide-y divide-ink-900/10 border-t border-ink-900/10">
          {notes.map((n) => (
            <li key={n.id} className="py-3">
              <p className="text-[13px] text-ink-500">
                {n.by.name} · <LocalTime iso={n.at} />
              </p>
              <p className="mt-1 text-sm whitespace-pre-line text-ink-900">{n.body}</p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-5">
          <EmptyState icon="document" title="No notes yet">
            Write what the next admin should know, like what the investor asked for on the phone.
          </EmptyState>
        </div>
      )}
    </Panel>
  );
}
