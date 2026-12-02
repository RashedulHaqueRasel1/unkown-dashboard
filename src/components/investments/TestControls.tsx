"use client";

import { useTestControls } from "@/hooks/investments/useTestControls";
import { GENERATE_DAYS_MAX } from "@/lib/investments/form";
import { ASSETS, NETWORKS, networkName } from "@/lib/money/labels";
import { Button, Dialog, Field, FormError, Notice, Panel, Select, TextInput, errorProps } from "@/components/ui";
import type { TestTarget } from "@/types/investments";

/**
 * The test buttons (flow F18). The page only renders this in a test
 * environment for someone with `test.controls`; the API also answers 404 to
 * every one of them in production.
 */
export function TestControls({ target, state = {} }: { target: TestTarget; state?: { running?: boolean; calculating?: boolean; kycApproved?: boolean } }) {
  const t = useTestControls(target);

  return (
    <Panel title="Test controls">
      <p className="text-sm text-ink-500">Only in the test environment. Nothing here is real money.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {target.kind === "investment" && state.running && (
          <Button onClick={() => void t.matureNow()} busy={t.maturing} busyLabel="Maturing…">
            Mature now
          </Button>
        )}
        {target.kind === "investment" && (state.running || state.calculating) && <Button onClick={t.payOut.open}>Pay out now</Button>}
        {target.kind === "investor" && <Button onClick={t.deposit.open}>Fake deposit</Button>}
        {target.kind === "investor" && !state.kycApproved && (
          <Button onClick={() => void t.approveKyc()} busy={t.approving} busyLabel="Approving…">
            Approve identity check instantly
          </Button>
        )}
        {target.kind === "product" && <Button onClick={t.sales.open}>Generate sales data</Button>}
      </div>
      {t.notice && (
        <div className="mt-4">
          <Notice tone="success">{t.notice}</Notice>
        </div>
      )}
      {t.error && (
        <div className="mt-4">
          <FormError>{t.error}</FormError>
        </div>
      )}

      <Dialog
        open={t.payOut.isOpen}
        onClose={t.payOut.close}
        title="Pay out now?"
        error={t.payOut.error}
        onSubmit={t.payOut.submit}
        actions={
          <>
            <Button onClick={t.payOut.close}>Cancel</Button>
            <Button type="submit" tone="primary" busy={t.payOut.pending} busyLabel="Paying out…">
              Pay out now
            </Button>
          </>
        }
      >
        <Field id="test-end-value" label="End unit value (optional)" hint="Leave it empty to use the current one. A lower value than the start tests a loss." error={t.payOut.fieldErrors.endUnitValue}>
          <TextInput
            id="test-end-value"
            inputMode="decimal"
            value={t.payOut.values.endUnitValue}
            onChange={(e) => t.payOut.setValue("endUnitValue", e.target.value)}
            className="tabular"
            {...errorProps("test-end-value", t.payOut.fieldErrors.endUnitValue)}
          />
        </Field>
      </Dialog>

      <Dialog
        open={t.deposit.isOpen}
        onClose={t.deposit.close}
        title="Make a fake deposit?"
        error={t.deposit.error}
        onSubmit={t.deposit.submit}
        actions={
          <>
            <Button onClick={t.deposit.close}>Cancel</Button>
            <Button type="submit" tone="primary" busy={t.deposit.pending} busyLabel="Making it…">
              {t.depositAmount ? `Deposit ${t.depositAmount}` : "Make deposit"}
            </Button>
          </>
        }
      >
        <p className="text-sm">It arrives as if from the payment provider: pending first, then completed within 30 seconds.</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id="test-asset" label="Coin" error={t.deposit.fieldErrors.asset}>
            <Select id="test-asset" value={t.deposit.values.asset} onChange={(e) => t.deposit.setValue("asset", e.target.value)} {...errorProps("test-asset", t.deposit.fieldErrors.asset)}>
              {ASSETS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </Select>
          </Field>
          <Field id="test-network" label="Network" error={t.deposit.fieldErrors.network}>
            <Select id="test-network" value={t.deposit.values.network} onChange={(e) => t.deposit.setValue("network", e.target.value)} {...errorProps("test-network", t.deposit.fieldErrors.network)}>
              {NETWORKS.map((n) => (
                <option key={n} value={n}>
                  {networkName(n)}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field id="test-amount" label="Amount in dollars" error={t.deposit.fieldErrors.amount}>
          <TextInput
            id="test-amount"
            inputMode="decimal"
            value={t.deposit.values.amount}
            onChange={(e) => t.deposit.setValue("amount", e.target.value)}
            className="tabular"
            {...errorProps("test-amount", t.deposit.fieldErrors.amount)}
          />
        </Field>
      </Dialog>

      <Dialog
        open={t.sales.isOpen}
        onClose={t.sales.close}
        title="Generate sample sales data?"
        error={t.sales.error}
        onSubmit={t.sales.submit}
        actions={
          <>
            <Button onClick={t.sales.close}>Cancel</Button>
            <Button type="submit" tone="primary" busy={t.sales.pending} busyLabel="Generating…">
              Generate
            </Button>
          </>
        }
      >
        <p className="text-sm">Only missing periods are filled, with random but plausible rows. Existing rows stay as they are.</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field id="test-days" label="Days back" hint={`1 to ${GENERATE_DAYS_MAX}.`} error={t.sales.fieldErrors.days}>
            <TextInput id="test-days" inputMode="numeric" value={t.sales.values.days} onChange={(e) => t.sales.setValue("days", e.target.value)} className="tabular" {...errorProps("test-days", t.sales.fieldErrors.days)} />
          </Field>
          <Field id="test-revenue" label="Average revenue per period ($)" error={t.sales.fieldErrors.averageRevenue}>
            <TextInput
              id="test-revenue"
              inputMode="decimal"
              value={t.sales.values.averageRevenue}
              onChange={(e) => t.sales.setValue("averageRevenue", e.target.value)}
              className="tabular"
              {...errorProps("test-revenue", t.sales.fieldErrors.averageRevenue)}
            />
          </Field>
        </div>
      </Dialog>
    </Panel>
  );
}
