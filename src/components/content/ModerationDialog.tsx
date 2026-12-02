"use client";

import type { useModeration } from "@/hooks/content/useContent";
import { Button, Dialog, Field, TextArea, errorProps } from "@/components/ui";

/** Hide or show an update, question or answer (A66). Hidden content leaves the investor app but is kept. */
export function ModerationDialog({ moderation }: { moderation: ReturnType<typeof useModeration> }) {
  const { form, target } = moderation;
  const hide = target?.hide ?? true;
  return (
    <Dialog
      open={form.isOpen}
      onClose={form.close}
      title={target ? `${hide ? "Hide" : "Show"} ${target.label}?` : "Hide?"}
      error={form.error}
      onSubmit={form.submit}
      actions={
        <>
          <Button onClick={form.close}>Cancel</Button>
          <Button type="submit" tone={hide ? "danger" : "primary"} busy={form.pending} busyLabel={hide ? "Hiding…" : "Showing…"}>
            {hide ? "Hide from investors" : "Show to investors"}
          </Button>
        </>
      }
    >
      <p className="text-sm">{hide ? "Investors stop seeing it at once. It isn't deleted, and you can show it again." : "Investors see it again at once."}</p>
      <Field id="moderation-reason" label="Reason" hint="Goes in the audit log. The company sees it in its activity." error={form.fieldErrors.reason}>
        <TextArea id="moderation-reason" rows={2} value={form.values.reason} onChange={(e) => form.setValue("reason", e.target.value)} {...errorProps("moderation-reason", form.fieldErrors.reason)} />
      </Field>
    </Dialog>
  );
}
