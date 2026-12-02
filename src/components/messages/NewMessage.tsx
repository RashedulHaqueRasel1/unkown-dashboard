"use client";

import { CodeStepFields } from "@/components/shared/StepUpParts";
import { useNewMessage } from "@/hooks/messages/useMessages";
import { AUDIENCES, BODY_MAX, INVESTORS_MAX, TITLE_MAX, needsProduct } from "@/lib/messages/form";
import { Button, Dialog, Field, Icon, Notice, Select, TextArea, TextInput, errorProps } from "@/components/ui";
import type { AudienceType, MessageProduct } from "@/types/messages";

/**
 * "New message" on Messages (flow F16, A111). First "Check who gets it"
 * counts the investors and shows the notification as they will see it; then
 * "Send" asks for a fresh code. Sent messages can't be taken back.
 */
export function NewMessage({ products }: { products: MessageProduct[] }) {
  const { notice, form: f, setAudience, links, titleLeft, bodyLeft } = useNewMessage(products);
  const count = f.preview?.recipientCount ?? null;

  return (
    <div className="flex flex-col gap-3">
      <div>
        <Button tone="primary" onClick={f.open} className="min-h-11">
          <Icon name="mail" className="size-[18px]" />
          New message
        </Button>
      </div>
      {notice && <Notice tone="success">{notice}</Notice>}

      <Dialog
        open={f.isOpen}
        onClose={f.close}
        title={f.askingCode ? "Send this message?" : "New message to investors"}
        wide
        error={f.error}
        onSubmit={f.submit}
        actions={
          <>
            <Button onClick={f.askingCode ? f.back : f.close}>{f.askingCode ? "Back" : "Cancel"}</Button>
            {f.ready ? (
              <Button type="submit" tone="primary" busy={f.pending} busyLabel={f.askingCode ? "Checking…" : "Sending…"}>
                {f.askingCode ? "Confirm and send" : count === null ? "Send" : `Send to ${count.toLocaleString("en-US")}`}
              </Button>
            ) : (
              <Button tone="primary" onClick={() => void f.check()} busy={f.checking} busyLabel="Counting…">
                Check who gets it
              </Button>
            )}
          </>
        }
      >
        {f.askingCode ? (
          <>
            <p className="text-sm">
              {count === null ? "This" : `${count.toLocaleString("en-US")} investor${count === 1 ? "" : "s"}`} will get it as a notification. It can&apos;t be taken back.
            </p>
            <CodeStepFields id="message-code" form={f} />
          </>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field id="message-audience" label="Who gets it" error={f.fieldErrors.audience}>
                <Select id="message-audience" value={f.values.audience} onChange={(e) => setAudience(e.target.value as AudienceType)}>
                  {AUDIENCES.map((a) => (
                    <option key={a.value} value={a.value}>
                      {a.label}
                    </option>
                  ))}
                </Select>
              </Field>
              {needsProduct(f.values.audience) && (
                <Field id="message-product" label="Product" error={f.fieldErrors.productId}>
                  <Select id="message-product" value={f.values.productId} onChange={(e) => f.setValue("productId", e.target.value)} {...errorProps("message-product", f.fieldErrors.productId)}>
                    <option value="">Choose a product</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {p.companyName}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}
            </div>
            {f.values.audience === "investors" && (
              <Field id="message-ids" label="Investor ids" hint={`From their investor pages, separated by commas or new lines. Up to ${INVESTORS_MAX.toLocaleString("en-US")}.`} error={f.fieldErrors.investorIds}>
                <TextArea id="message-ids" rows={3} value={f.values.investorIds} onChange={(e) => f.setValue("investorIds", e.target.value)} className="font-mono text-sm" {...errorProps("message-ids", f.fieldErrors.investorIds)} />
              </Field>
            )}
            <Field id="message-title" label="Title" aside={<Left left={titleLeft} max={TITLE_MAX} />} error={f.fieldErrors.title}>
              <TextInput id="message-title" value={f.values.title} onChange={(e) => f.setValue("title", e.target.value)} {...errorProps("message-title", f.fieldErrors.title)} />
            </Field>
            <Field id="message-body" label="Message" hint="Plain text, written for investors: short and calm." aside={<Left left={bodyLeft} max={BODY_MAX} />} error={f.fieldErrors.body}>
              <TextArea id="message-body" rows={3} value={f.values.body} onChange={(e) => f.setValue("body", e.target.value)} {...errorProps("message-body", f.fieldErrors.body)} />
            </Field>
            <Field id="message-link" label="Tapping it opens" error={f.fieldErrors.link}>
              <Select id="message-link" value={f.values.link} onChange={(e) => f.setValue("link", e.target.value as typeof f.values.link)} {...errorProps("message-link", f.fieldErrors.link)}>
                {links.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </Select>
            </Field>

            {f.preview && (
              <div className="flex flex-col gap-3 rounded-2xl border border-ink-900/10 bg-sand-50 p-4">
                <p className="text-sm font-semibold text-ink-900">
                  {count === 0 ? "Nobody matches yet, so nobody would get it." : `${count?.toLocaleString("en-US")} investor${count === 1 ? "" : "s"} will get this:`}
                </p>
                <div className="rounded-xl bg-white p-3 shadow-sm">
                  <p className="text-sm font-semibold text-ink-900">{f.values.title.trim()}</p>
                  <p className="mt-0.5 text-sm text-ink-700">{f.values.body.trim()}</p>
                </div>
                <p className="text-xs text-ink-500">Sending can&apos;t be undone. It asks for your code next.</p>
              </div>
            )}
          </>
        )}
      </Dialog>
    </div>
  );
}

function Left({ left, max }: { left: number; max: number }) {
  return <span className={left < 0 ? "text-xs font-medium text-danger-700" : "text-xs text-ink-500"}>{`${max - left} of ${max}`}</span>;
}
