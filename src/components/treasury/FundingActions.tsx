"use client";

import { CodeStepFields } from "@/components/shared/StepUpParts";
import { useCompanyFunding } from "@/hooks/treasury/useTreasury";
import { ASSETS, NETWORKS, networkName } from "@/lib/money/labels";
import { Button, Checkbox, Dialog, Field, Notice, Select, TextArea, TextInput, errorProps } from "@/components/ui";
import type { ReactNode } from "react";

type CodeForm = { askingCode: boolean; back: () => void; close: () => void; pending: boolean };

function Actions({ form, label }: { form: CodeForm; label: string }) {
  return (
    <>
      <Button onClick={form.askingCode ? form.back : form.close}>{form.askingCode ? "Back" : "Cancel"}</Button>
      <Button type="submit" tone="primary" busy={form.pending} busyLabel={form.askingCode ? "Checking…" : "Recording…"}>
        {form.askingCode ? "Confirm" : label}
      </Button>
    </>
  );
}

function ProductSelect({ id, value, onChange, products }: { id: string; value: string; onChange: (v: string) => void; products: { id: string; name: string }[] }) {
  return (
    <Field id={id} label="Product">
      <Select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Not tied to one product</option>
        {products.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </Select>
    </Field>
  );
}

function CoinFields({ id, asset, network, errors, onAsset, onNetwork }: { id: string; asset: string; network: string; errors: Record<string, string>; onAsset: (v: string) => void; onNetwork: (v: string) => void }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Field id={`${id}-asset`} label="Coin" error={errors.asset}>
        <Select id={`${id}-asset`} value={asset} onChange={(e) => onAsset(e.target.value)} {...errorProps(`${id}-asset`, errors.asset)}>
          {ASSETS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </Select>
      </Field>
      <Field id={`${id}-network`} label="Network" error={errors.network}>
        <Select id={`${id}-network`} value={network} onChange={(e) => onNetwork(e.target.value)} {...errorProps(`${id}-network`, errors.network)}>
          {NETWORKS.map((n) => (
            <option key={n} value={n}>
              {networkName(n)}
            </option>
          ))}
        </Select>
      </Field>
    </div>
  );
}

function Text({ id, label, value, onChange, error, hint, mono }: { id: string; label: string; value: string; onChange: (v: string) => void; error?: string; hint?: ReactNode; mono?: boolean }) {
  return (
    <Field id={id} label={label} hint={hint} error={error}>
      <TextInput id={id} value={value} onChange={(e) => onChange(e.target.value)} className={mono ? "font-mono text-[13px]" : undefined} {...errorProps(id, error)} />
    </Field>
  );
}

/**
 * "Record money sent" and "Record profit share received" on a company's
 * Funding (A121, A122). The transfers themselves happen outside this system;
 * these record them, with a reason and a fresh code.
 */
export function FundingActions({ companyId, companyName, products, now }: { companyId: string; companyName: string; products: { id: string; name: string }[]; now: number }) {
  const { notice, sent: s, received: r } = useCompanyFunding(companyId, now);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button tone="primary" onClick={s.open} className="min-h-11">
          Record money sent
        </Button>
        <Button onClick={r.open} className="min-h-11">
          Record profit share received
        </Button>
      </div>
      {notice && <Notice tone="success">{notice}</Notice>}

      <Dialog open={s.isOpen} onClose={s.close} wide title={`Record money sent to ${companyName}`} error={s.error} onSubmit={s.submit} actions={<Actions form={s} label="Record sent" />}>
        {s.askingCode ? (
          <CodeStepFields id="sent-code" form={s} />
        ) : (
          <>
            <p className="text-sm">Send it from the reserve fund&apos;s wallet first, then record it here. It comes out of the reserve fund.</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <ProductSelect id="sent-product" value={s.values.productId} onChange={(v) => s.setValue("productId", v)} products={products} />
              <Text id="sent-amount" label="Amount in dollars" value={s.values.amount} onChange={(v) => s.setValue("amount", v)} error={s.fieldErrors.amount} />
            </div>
            <CoinFields id="sent" asset={s.values.asset} network={s.values.network} errors={s.fieldErrors} onAsset={(v) => s.setValue("asset", v)} onNetwork={(v) => s.setValue("network", v)} />
            <Text id="sent-address" label="Their address" value={s.values.address} onChange={(v) => s.setValue("address", v)} error={s.fieldErrors.address} mono />
            <Text id="sent-hash" label="Transaction hash" value={s.values.txHash} onChange={(v) => s.setValue("txHash", v)} error={s.fieldErrors.txHash} mono />
            <Field id="sent-on" label="Sent on (UTC)" error={s.fieldErrors.sentOn}>
              <TextInput id="sent-on" type="date" value={s.values.sentOn} onChange={(e) => s.setValue("sentOn", e.target.value)} {...errorProps("sent-on", s.fieldErrors.sentOn)} />
            </Field>
            <Field id="sent-reason" label="Reason" hint="Goes in the audit log, e.g. “First funding for Premium tea blend.”" error={s.fieldErrors.reason}>
              <TextArea id="sent-reason" rows={2} value={s.values.reason} onChange={(e) => s.setValue("reason", e.target.value)} {...errorProps("sent-reason", s.fieldErrors.reason)} />
            </Field>
          </>
        )}
      </Dialog>

      <Dialog open={r.isOpen} onClose={r.close} wide title={`Record profit share from ${companyName}`} error={r.error} onSubmit={r.submit} actions={<Actions form={r} label="Record received" />}>
        {r.askingCode ? (
          <CodeStepFields id="received-code" form={r} />
        ) : (
          <>
            <p className="text-sm">Record it once the money has arrived. It goes into the reserve fund.</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <ProductSelect id="received-product" value={r.values.productId} onChange={(v) => r.setValue("productId", v)} products={products} />
              <Text id="received-amount" label="Amount in dollars" value={r.values.amount} onChange={(v) => r.setValue("amount", v)} error={r.fieldErrors.amount} />
              <Field id="received-from" label="Pays for, from (UTC)" error={r.fieldErrors.periodFrom}>
                <TextInput id="received-from" type="date" value={r.values.periodFrom} onChange={(e) => r.setValue("periodFrom", e.target.value)} {...errorProps("received-from", r.fieldErrors.periodFrom)} />
              </Field>
              <Field id="received-to" label="Pays for, to (UTC)" error={r.fieldErrors.periodTo}>
                <TextInput id="received-to" type="date" value={r.values.periodTo} onChange={(e) => r.setValue("periodTo", e.target.value)} {...errorProps("received-to", r.fieldErrors.periodTo)} />
              </Field>
            </div>
            <Checkbox checked={r.values.byCrypto} onChange={(e) => r.setValue("byCrypto", e.target.checked)} label="Paid in crypto" hint="Untick for a payment made another way, then write its reference." />
            {r.values.byCrypto ? (
              <>
                <CoinFields id="received" asset={r.values.asset} network={r.values.network} errors={r.fieldErrors} onAsset={(v) => r.setValue("asset", v)} onNetwork={(v) => r.setValue("network", v)} />
                <Text id="received-hash" label="Transaction hash" value={r.values.txHash} onChange={(v) => r.setValue("txHash", v)} error={r.fieldErrors.txHash} mono />
              </>
            ) : (
              <Text id="received-reference" label="Reference" hint="How it was paid, e.g. a bank reference." value={r.values.reference} onChange={(v) => r.setValue("reference", v)} error={r.fieldErrors.reference} />
            )}
            <Field id="received-on" label="Received on (UTC)" error={r.fieldErrors.receivedOn}>
              <TextInput id="received-on" type="date" value={r.values.receivedOn} onChange={(e) => r.setValue("receivedOn", e.target.value)} {...errorProps("received-on", r.fieldErrors.receivedOn)} />
            </Field>
            <Field id="received-reason" label="Note (optional)" hint="Goes in the audit log." error={r.fieldErrors.reason}>
              <TextArea id="received-reason" rows={2} value={r.values.reason} onChange={(e) => r.setValue("reason", e.target.value)} {...errorProps("received-reason", r.fieldErrors.reason)} />
            </Field>
          </>
        )}
      </Dialog>
    </div>
  );
}
