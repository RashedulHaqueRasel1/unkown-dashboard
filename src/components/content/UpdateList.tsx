"use client";

import { useModeration, useUpdates } from "@/hooks/content/useContent";
import { UPDATE_BODY, UPDATE_TITLE, charactersLeft } from "@/lib/content/form";
import { Button, Dialog, EmptyState, Field, LocalTime, Notice, StatusBadge, TextArea, TextInput, errorProps } from "@/components/ui";
import { ModerationDialog } from "./ModerationDialog";
import type { ProductUpdate } from "@/types/content";

/**
 * A product's updates (flow F9): write one (published at once, investors and
 * watchers told), edit (shown as "Edited"), and, for an admin, hide or show.
 */
export function UpdateList({
  productId,
  updates,
  canWrite,
  canModerate,
  companyId,
}: {
  productId: string;
  updates: ProductUpdate[];
  canWrite: boolean;
  canModerate: boolean;
  companyId?: string;
}) {
  const u = useUpdates(productId, companyId);
  const m = useModeration();
  const form = u.form;

  return (
    <div className="flex flex-col gap-4">
      {canWrite && (
        <div>
          <Button tone="primary" onClick={u.startNew}>
            Write an update
          </Button>
        </div>
      )}
      {u.notice && <Notice tone="success">{u.notice}</Notice>}

      {updates.length === 0 ? (
        <div className="rounded-2xl border border-ink-900/10">
          <EmptyState icon="document" title="No updates yet" action={canWrite ? <Button tone="primary" onClick={u.startNew}>Write an update</Button> : undefined}>
            Updates tell investors what is happening: a new shop, a delay, a good month.
          </EmptyState>
        </div>
      ) : (
        <ul className="divide-y divide-ink-900/10 border-y border-ink-900/10">
          {updates.map((up) => (
            <li key={up.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 text-sm">
                <p className="flex flex-wrap items-center gap-2 font-semibold text-ink-900">
                  {up.title}
                  {up.hidden && <StatusBadge tone="danger">Hidden</StatusBadge>}
                </p>
                <p className="text-ink-500">
                  {up.author.name}
                  {up.author.onBehalfOf ? ` for ${up.author.onBehalfOf.name}` : ""} · <LocalTime iso={up.postedAt} />
                  {up.editedAt && " · Edited"}
                </p>
                <p className="mt-2 whitespace-pre-line text-ink-700">{up.body}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                {canWrite && <Button onClick={() => u.startEdit(up)}>Edit</Button>}
                {canModerate && (
                  <Button tone={up.hidden ? "secondary" : "quiet"} onClick={() => m.start({ kind: "update", id: up.id, hide: !up.hidden, label: `“${up.title}”` })}>
                    {up.hidden ? "Show" : "Hide"}
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog
        open={form.isOpen}
        onClose={form.close}
        wide
        title={u.editing ? "Edit the update" : "Write an update"}
        error={form.error}
        onSubmit={form.submit}
        actions={
          <>
            <Button onClick={form.close}>Cancel</Button>
            <Button type="submit" tone="primary" busy={form.pending} busyLabel={u.editing ? "Saving…" : "Publishing…"}>
              {u.editing ? "Save update" : "Publish update"}
            </Button>
          </>
        }
      >
        <p className="text-sm">{u.editing ? "Investors see the new text marked “Edited”." : "It's published at once. Investors in this product and people watching it are told."}</p>
        <Field id="update-title" label="Title" hint={charactersLeft(form.values.title, UPDATE_TITLE.max) ?? undefined} error={form.fieldErrors.title}>
          <TextInput id="update-title" value={form.values.title} maxLength={UPDATE_TITLE.max + 20} onChange={(e) => form.setValue("title", e.target.value)} {...errorProps("update-title", form.fieldErrors.title)} />
        </Field>
        <Field id="update-body" label="Update" hint={charactersLeft(form.values.body, UPDATE_BODY.max) ?? "Plain text. Line breaks are kept."} error={form.fieldErrors.body}>
          <TextArea id="update-body" rows={8} value={form.values.body} onChange={(e) => form.setValue("body", e.target.value)} {...errorProps("update-body", form.fieldErrors.body)} />
        </Field>
      </Dialog>

      <ModerationDialog moderation={m} />
    </div>
  );
}
