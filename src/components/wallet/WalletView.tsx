"use client";

import { CodeStepFields } from "@/components/shared/StepUpParts";
import { useTronLinkSend, useWalletAdmin, useWalletLive, useWithdrawalSend } from "@/hooks/wallet/useWallet";
import { NETWORK_LABEL, shortAddress } from "@/lib/wallet/form";
import { cn } from "@/lib/utils/cn";
import { formatCents } from "@/lib/utils/format";
import { Button, DataTable, Dialog, EmptyState, Field, LocalTime, Notice, Panel, Select, StatGrid, StatTile, StatusBadge, TextArea, TextInput, errorProps, type BadgeTone, type Column } from "@/components/ui";
import type { AwaitingSignature, ChainNetwork, NetworkInfo, PayoutStatus, TreasuryWallet, WalletOverview, WalletTransfer } from "@/types/wallet";

const NETWORKS: ChainNetwork[] = ["TRC20", "BEP20"];
const SHORT: Record<ChainNetwork, string> = { TRC20: "TRON", BEP20: "BEP-20" };
const chainLabel = (n: NetworkInfo) => (n.chain === "mainnet" ? `${SHORT[n.network]} mainnet: real money` : `${SHORT[n.network]} ${n.chain === "nile" ? "Nile" : "testnet"}: test USDT`);

const money = (cents: number | null) => (cents === null ? "—" : formatCents(cents));

const STATUS: Record<TreasuryWallet["status"], { label: string; tone: BadgeTone }> = {
  pending: { label: "Turns on soon", tone: "caution" },
  active: { label: "Active", tone: "live" },
  disabled: { label: "Off", tone: "neutral" },
};

const KIND: Record<string, { label: string; tone: BadgeTone }> = {
  deposit: { label: "Deposit, matched", tone: "success" },
  unmatched: { label: "Deposit, not matched", tone: "caution" },
  withdrawal: { label: "Withdrawal", tone: "success" },
  internal: { label: "Between our wallets", tone: "neutral" },
  reserve: { label: "Reserve top-up", tone: "success" },
  unknown: { label: "Not matched to anything", tone: "danger" },
  pending: { label: "Checking", tone: "neutral" },
};

const alertTone = (level: string) => (level === "alert" ? "caution" : level === "warning" ? "caution" : "info");

/**
 * The Wallet page, once unlocked: what the wallets hold against what the
 * books say, warnings, whether the server can send by itself on each
 * network, withdrawals still to send, our TRON and BEP-20 addresses, and the
 * latest transfers the chains showed. It refreshes itself.
 */
export function WalletView({ data, now }: { data: WalletOverview; now: number }) {
  useWalletLive();
  const admin = useWalletAdmin();
  const tron = useTronLinkSend();
  const send = useWithdrawalSend();
  const t = data.totals;
  const shown = data.wallets.filter((w) => w.network === admin.network);
  const diffTone = t.differenceCents === 0 ? "green" : "caution";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        {data.networks.length ? (
          data.networks.map((n) => (
            <StatusBadge key={n.network} tone={n.chain === "mainnet" ? "live" : "caution"}>
              {chainLabel(n)}
            </StatusBadge>
          ))
        ) : (
          <StatusBadge tone={data.network === "mainnet" ? "live" : "caution"}>{data.network === "mainnet" ? "Tron Mainnet: real money" : "Nile test network: test USDT"}</StatusBadge>
        )}
        {!data.providerOn && <StatusBadge tone="danger">Crypto is not switched on in the API (CRYPTO_PROVIDER=chain)</StatusBadge>}
        <Button onClick={admin.lock} busy={admin.locking} busyLabel="Locking…" className="ml-auto min-h-11">
          Lock now
        </Button>
      </div>

      <StatGrid>
        <StatTile label="In hot wallets" value={money(t.hotCents)} hint={t.hotTargetCents ? `About 3 days of withdrawals is ${formatCents(t.hotTargetCents)}` : "Used for deposits and withdrawals"} icon="wallet" />
        <StatTile label="In cold wallet" value={money(t.coldCents)} hint="Kept offline on the Ledger" icon="vault" />
        <StatTile label="Investors' wallets" value={money(t.investorWalletsCents)} hint="What investors could withdraw" icon="users" tone={t.onChainCents < t.investorWalletsCents ? "danger" : "navy"} />
        <StatTile label="Chain vs books" value={money(t.differenceCents)} hint={`Chain ${formatCents(t.onChainCents)}, books ${formatCents(t.booksCents)}`} icon="scale" tone={diffTone} />
      </StatGrid>

      {data.alerts.length > 0 && (
        <div className="flex flex-col gap-2">
          {data.alerts.map((a) => (
            <Notice key={`${a.code}-${a.message}`} tone={alertTone(a.level)}>
              {a.level === "alert" ? <strong className="font-semibold text-danger-700">Check now: </strong> : null}
              {a.message}
            </Notice>
          ))}
        </div>
      )}

      <Panel title="Sending by itself">
        <p className="mt-1 text-sm text-ink-500">
          When an admin approves a withdrawal, the server sends it from the payout wallet with its key. The key is encrypted in the server&apos;s settings and never shown here. Up to{" "}
          {formatCents(data.autoSendMaxCents)} per withdrawal and {formatCents(data.autoSendDailyCents)} a day; above that, send it by hand.
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {NETWORKS.map((n) => (
            <PayoutCard key={n} network={n} status={data.payout.find((p) => p.network === n)} />
          ))}
        </ul>
      </Panel>

      <Panel title="Withdrawals to send">
        <p className="mt-1 text-sm text-ink-500">
          Approved withdrawals the server hasn&apos;t sent, or sent and waiting for the chain. Send again with the payout key, send from TronLink (TRON), or send from any of our hot wallets and enter the TXID. It completes by
          itself when the chain shows exactly that transfer.
        </p>
        {tron.notice && <div className="mt-3"><Notice tone="success">{tron.notice}</Notice></div>}
        {tron.error && <div className="mt-3"><Notice tone="caution">{tron.error}</Notice></div>}
        {send.notice && <div className="mt-3"><Notice tone="success">{send.notice}</Notice></div>}
        {send.failed && <div className="mt-3"><Notice tone="caution">{send.failed}</Notice></div>}
        {tron.busy && tron.stepText && <p className="mt-3 text-sm font-medium text-navy-800" role="status">{tron.stepText}</p>}
        <div className="mt-4">
          <DataTable caption="Withdrawals to send" columns={sendColumns(tron, send, data.payout, now)} rows={data.awaitingSignature} rowKey={(w) => w.id} empty={<EmptyState icon="check" title="Nothing to send">Approved withdrawals the server couldn&apos;t send show here.</EmptyState>} />
        </div>
      </Panel>

      <Panel title="Our addresses" actions={<Button tone="primary" onClick={admin.add.open} className="min-h-11">Add address</Button>}>
        <p className="mt-1 text-sm text-ink-500">
          Addresses only. Up to 50 hot addresses per network: each deposit gets one of them at random. A new address is on as soon as you add it, and every admin is emailed.
        </p>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Network">
          {NETWORKS.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={admin.network === n}
              onClick={() => admin.setNetwork(n)}
              className={cn(
                "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition",
                admin.network === n ? "border-navy-900 bg-navy-900 text-white" : "border-mist-300 bg-white text-ink-700 hover:bg-mist-50",
              )}
            >
              {NETWORK_LABEL[n]}
              <span className="tabular text-xs opacity-80">{data.wallets.filter((w) => w.network === n && w.status !== "disabled").length}</span>
            </button>
          ))}
        </div>
        {admin.notice && <div className="mt-3"><Notice tone="success">{admin.notice}</Notice></div>}
        {admin.rowError && <div className="mt-3"><Notice tone="caution">{admin.rowError}</Notice></div>}
        <div className="mt-4">
          <DataTable
            caption={`Our ${SHORT[admin.network]} addresses`}
            columns={walletColumns(admin)}
            rows={shown}
            rowKey={(w) => w.id}
            empty={<EmptyState icon="wallet" title={`No ${SHORT[admin.network]} addresses yet`}>Add the hot wallets investors deposit to, and a cold wallet.</EmptyState>}
          />
        </div>
      </Panel>

      <Panel title="Latest transfers on chain">
        <div className="mt-4">
          <DataTable caption="Latest transfers" columns={transferColumns} rows={data.recentTransfers} rowKey={(x) => x.id} empty={<EmptyState icon="arrowDown" title="No transfers yet">Deposits and withdrawals show here once the chain confirms them.</EmptyState>} />
        </div>
      </Panel>

      <AddWalletDialog form={admin.add} />
      <DisableWalletDialog form={admin.disable} />
      <SendAgainDialog send={send} />
      <ManualTxDialog send={send} />
    </div>
  );
}

/** One network's payout wallet: ready, key missing, or its address not added here. */
function PayoutCard({ network, status }: { network: ChainNetwork; status: PayoutStatus | undefined }) {
  const ready = !!status?.keyLoaded && status.onPage;
  return (
    <li className="rounded-xl border border-mist-200 p-4">
      <p className="text-sm font-semibold text-ink-900">{NETWORK_LABEL[network]}</p>
      <div className="mt-2">
        {ready ? (
          <StatusBadge tone="success">{`Payout key loaded ✓, sends from ${status?.walletLabel ?? "the payout wallet"}`}</StatusBadge>
        ) : status?.keyLoaded ? (
          <StatusBadge tone="danger">Key loaded, but its address isn&apos;t an active hot wallet here</StatusBadge>
        ) : (
          <StatusBadge tone="caution">No payout key: send by hand</StatusBadge>
        )}
      </div>
      {status?.address && <p className="mt-2 break-all font-mono text-[13px] text-ink-500">{status.address}</p>}
    </li>
  );
}

function sendColumns(tron: ReturnType<typeof useTronLinkSend>, send: ReturnType<typeof useWithdrawalSend>, payout: PayoutStatus[], now: number): Column<AwaitingSignature>[] {
  const canAuto = (n: ChainNetwork) => payout.some((p) => p.network === n && p.keyLoaded && p.onPage);
  return [
    {
      key: "investor",
      header: "Investor",
      cell: (w) => (
        <span className="flex flex-col">
          <span className="font-medium text-ink-900">{w.investor.name}</span>
          <span className="text-[13px] text-ink-500">{w.reference}</span>
          {w.chainNote && <span className="text-[13px] font-medium text-danger-700">{w.chainNote}</span>}
        </span>
      ),
    },
    { key: "network", header: "Network", cell: (w) => SHORT[w.network] },
    { key: "amount", header: "They get", cell: (w) => `${formatCents(w.receiveCents)} USDT`, numeric: true },
    { key: "to", header: "To", cell: (w) => <span className="font-mono text-[13px]" title={w.to}>{shortAddress(w.to)}</span>, hideOnPhone: true },
    {
      key: "send",
      header: "Send",
      cell: (w) =>
        w.state === "sent" ? (
          <span className="flex flex-col gap-1">
            <StatusBadge tone="live">{w.auto ? "Sent by the server, waiting for the chain" : "Sent, waiting for the chain"}</StatusBadge>
            {w.explorerUrl && (
              <a href={w.explorerUrl} target="_blank" rel="noreferrer" className="text-[13px] font-medium text-navy-800 underline">
                {w.network === "BEP20" ? "See on BscScan" : "See on Tronscan"}
              </a>
            )}
            {w.broadcastAt && <span className="text-[13px] text-ink-500">{Math.max(0, Math.round((now - Date.parse(w.broadcastAt)) / 60_000))} min ago</span>}
          </span>
        ) : w.signingBy ? (
          <StatusBadge tone="caution">{`${w.signingBy} is sending it`}</StatusBadge>
        ) : (
          <span className="flex flex-wrap gap-2">
            {canAuto(w.network) && (
              <Button tone="primary" onClick={() => send.again.open(w)} disabled={tron.busy} className="min-h-11">
                Send again
              </Button>
            )}
            {w.network === "TRC20" && (
              <Button onClick={() => void tron.send(w)} disabled={tron.busy} busy={tron.sendingId === w.id} busyLabel="Sending…" className="min-h-11">
                Send with TronLink
              </Button>
            )}
            <Button onClick={() => send.manual.open(w)} disabled={tron.busy} className="min-h-11">
              Enter TXID
            </Button>
          </span>
        ),
    },
  ];
}

function walletColumns(admin: ReturnType<typeof useWalletAdmin>): Column<TreasuryWallet>[] {
  return [
    {
      key: "name",
      header: "Wallet",
      cell: (w) => (
        <span className="flex flex-col">
          <span className="font-medium text-ink-900">{w.label}</span>
          <span className="break-all font-mono text-[13px] text-ink-500">{w.address}</span>
        </span>
      ),
    },
    { key: "kind", header: "Kind", cell: (w) => (w.kind === "hot" ? "Hot" : "Cold") },
    {
      key: "status",
      header: "Status",
      cell: (w) => (
        <span className="flex flex-col gap-1">
          <StatusBadge tone={STATUS[w.status].tone}>{STATUS[w.status].label}</StatusBadge>
          {w.status === "pending" && (
            <span className="text-[13px] text-ink-500">
              On at <LocalTime iso={w.activatesAt} />
            </span>
          )}
          {w.kind === "hot" && w.status !== "disabled" && !w.depositsOn && <span className="text-[13px] text-caution-700">No new deposits</span>}
        </span>
      ),
    },
    { key: "usdt", header: "USDT", cell: (w) => money(w.usdtCents), numeric: true },
    {
      key: "gas",
      header: "Gas",
      cell: (w) => (
        <span className={w.lowGas ? "font-semibold text-danger-700" : undefined}>
          {w.gas === null ? "—" : `${w.gas.toLocaleString("en", { maximumFractionDigits: 4 })} ${w.gasSymbol}`}
        </span>
      ),
      numeric: true,
      hideOnPhone: true,
    },
    { key: "open", header: "Open requests", cell: (w) => (w.kind === "hot" ? w.openRequests : "—"), numeric: true, hideOnPhone: true },
    {
      key: "actions",
      header: "Actions",
      cell: (w) =>
        w.status === "disabled" ? (
          <span className="text-[13px] text-ink-500">{w.disableReason ?? "Off"}</span>
        ) : (
          <span className="flex flex-wrap gap-2">
            {w.kind === "hot" && (
              <Button onClick={() => void admin.toggleDeposits(w)} disabled={admin.switching} className="min-h-11">
                {w.depositsOn ? "Stop deposits" : "Take deposits"}
              </Button>
            )}
            <Button tone="danger" onClick={() => admin.disable.open(w)} className="min-h-11">
              Turn off
            </Button>
          </span>
        ),
    },
  ];
}

const transferColumns: Column<WalletTransfer>[] = [
  {
    key: "what",
    header: "What",
    cell: (x) => (
      <span className="flex flex-col gap-1">
        <StatusBadge tone={(KIND[x.kind] ?? KIND.unknown).tone}>{(KIND[x.kind] ?? KIND.unknown).label}</StatusBadge>
        <span className="text-[13px] text-ink-500">
          {x.direction === "in" ? "Into" : "Out of"} {x.wallet}
        </span>
      </span>
    ),
  },
  { key: "amount", header: "USDT", cell: (x) => `${x.direction === "in" ? "+" : "−"}${formatCents(x.amountCents)}`, numeric: true },
  { key: "other", header: "Other side", cell: (x) => <span className="font-mono text-[13px]">{shortAddress(x.direction === "in" ? x.from : x.to)}</span>, hideOnPhone: true },
  { key: "when", header: "When", cell: (x) => <LocalTime iso={x.blockAt} />, hideOnPhone: true },
  {
    key: "tx",
    header: "Transaction",
    cell: (x) => (
      <a href={x.explorerUrl} target="_blank" rel="noreferrer" className="font-mono text-[13px] text-navy-800 underline">
        {shortAddress(x.txHash)}
      </a>
    ),
  },
];

function AddWalletDialog({ form: f }: { form: ReturnType<typeof useWalletAdmin>["add"] }) {
  return (
    <Dialog
      open={f.isOpen}
      onClose={f.close}
      title="Add a wallet address"
      error={f.error}
      onSubmit={f.submit}
      actions={
        <>
          <Button onClick={f.askingCode ? f.back : f.close}>{f.askingCode ? "Back" : "Cancel"}</Button>
          <Button type="submit" tone="primary" busy={f.pending} busyLabel={f.askingCode ? "Checking…" : "Adding…"}>
            {f.askingCode ? "Confirm" : "Add address"}
          </Button>
        </>
      }
    >
      {f.askingCode ? (
        <CodeStepFields id="wallet-add-code" form={f} />
      ) : (
        <>
          <p className="text-sm">
            Paste the <strong>address</strong> only. Never paste a private key or recovery words anywhere on this site. The address is on as soon as you add it, and every admin is emailed.
          </p>
          <Field id="wallet-add-network" label="Network" error={f.fieldErrors.network}>
            <Select id="wallet-add-network" value={f.values.network} onChange={(e) => f.setValue("network", e.target.value === "BEP20" ? "BEP20" : "TRC20")}>
              <option value="TRC20">{NETWORK_LABEL.TRC20}</option>
              <option value="BEP20">{NETWORK_LABEL.BEP20}</option>
            </Select>
          </Field>
          <Field id="wallet-add-label" label="Name" hint="For example “Hot 3” or “Cold (Ledger)”." error={f.fieldErrors.label}>
            <TextInput id="wallet-add-label" value={f.values.label} onChange={(e) => f.setValue("label", e.target.value)} {...errorProps("wallet-add-label", f.fieldErrors.label)} />
          </Field>
          <Field
            id="wallet-add-address"
            label={f.values.network === "BEP20" ? "BEP-20 address" : "Tron address"}
            hint={f.values.network === "BEP20" ? "Starts with 0x, 42 characters." : "Starts with T, 34 characters."}
            error={f.fieldErrors.address}
          >
            <TextInput id="wallet-add-address" autoComplete="off" spellCheck={false} value={f.values.address} onChange={(e) => f.setValue("address", e.target.value.trim())} className="font-mono" {...errorProps("wallet-add-address", f.fieldErrors.address)} />
          </Field>
          <Field id="wallet-add-kind" label="Kind" hint="Hot: shown to investors and sends withdrawals. Cold: never shown, keeps the rest safe." error={f.fieldErrors.kind}>
            <Select id="wallet-add-kind" value={f.values.kind} onChange={(e) => f.setValue("kind", e.target.value === "cold" ? "cold" : "hot")}>
              <option value="hot">Hot wallet</option>
              <option value="cold">Cold wallet (Ledger)</option>
            </Select>
          </Field>
          <Field id="wallet-add-reason" label="Reason" hint="Goes in the audit log and the email to admins." error={f.fieldErrors.reason}>
            <TextArea id="wallet-add-reason" rows={2} value={f.values.reason} onChange={(e) => f.setValue("reason", e.target.value)} {...errorProps("wallet-add-reason", f.fieldErrors.reason)} />
          </Field>
        </>
      )}
    </Dialog>
  );
}

function DisableWalletDialog({ form: f }: { form: ReturnType<typeof useWalletAdmin>["disable"] }) {
  const name = f.target?.label ?? "this wallet";
  return (
    <Dialog
      open={f.isOpen}
      onClose={f.close}
      title={`Turn off ${name}?`}
      error={f.error}
      onSubmit={f.submit}
      actions={
        <>
          <Button onClick={f.askingCode ? f.back : f.close}>{f.askingCode ? "Back" : "Cancel"}</Button>
          <Button type="submit" tone="danger" busy={f.pending} busyLabel={f.askingCode ? "Checking…" : "Turning off…"}>
            {f.askingCode ? "Confirm" : "Turn off"}
          </Button>
        </>
      }
    >
      {f.askingCode ? (
        <CodeStepFields id="wallet-off-code" form={f} />
      ) : (
        <>
          <p className="text-sm">
            Investors won&apos;t be shown {f.target ? <span className="font-mono">{shortAddress(f.target.address)}</span> : "it"} again, and open deposit requests on it are cancelled. It stays on the list for its history and can&apos;t be turned back on. Money still in it stays there: move it from its own wallet app or the Ledger.
          </p>
          <Field id="wallet-off-reason" label="Reason" hint="Goes in the audit log and the email to admins." error={f.fieldErrors.reason}>
            <TextArea id="wallet-off-reason" rows={2} value={f.values.reason} onChange={(e) => f.setValue("reason", e.target.value)} {...errorProps("wallet-off-reason", f.fieldErrors.reason)} />
          </Field>
        </>
      )}
    </Dialog>
  );
}

function SendAgainDialog({ send }: { send: ReturnType<typeof useWithdrawalSend> }) {
  const f = send.again;
  const w = send.target;
  return (
    <Dialog
      open={f.isOpen}
      onClose={f.close}
      title="Send this withdrawal now?"
      error={f.error}
      onSubmit={f.submit}
      actions={
        <>
          <Button onClick={f.askingCode ? f.back : f.close}>{f.askingCode ? "Back" : "Cancel"}</Button>
          <Button type="submit" tone="primary" busy={f.pending} busyLabel={f.askingCode ? "Checking…" : "Sending…"}>
            {f.askingCode ? "Confirm" : "Send"}
          </Button>
        </>
      }
    >
      {f.askingCode ? (
        <CodeStepFields id="wallet-send-code" form={f} />
      ) : w ? (
        <p className="text-sm">
          The server sends <strong className="tabular">{formatCents(w.receiveCents)} USDT</strong> on {SHORT[w.network]} to <span className="break-all font-mono">{w.to}</span> for {w.investor.name} ({w.reference}), from
          the payout wallet. This can&apos;t be undone.
        </p>
      ) : null}
    </Dialog>
  );
}

function ManualTxDialog({ send }: { send: ReturnType<typeof useWithdrawalSend> }) {
  const f = send.manual;
  const w = send.target;
  const bsc = w?.network === "BEP20";
  return (
    <Dialog
      open={f.isOpen}
      onClose={f.close}
      title="Enter the transaction ID"
      error={f.error}
      onSubmit={f.submit}
      actions={
        <>
          <Button onClick={f.close}>Cancel</Button>
          <Button type="submit" tone="primary" busy={f.pending} busyLabel="Saving…">
            Save
          </Button>
        </>
      }
    >
      {w && (
        <p className="text-sm">
          Sent <strong className="tabular">{formatCents(w.receiveCents)} USDT</strong> on {SHORT[w.network]} to <span className="break-all font-mono">{w.to}</span> yourself? Enter its transaction ID and the hot wallet it
          was sent from. Nothing is sent from here.
        </p>
      )}
      <Field id="wallet-tx-hash" label="Transaction ID (TXID)" hint={bsc ? "0x and 64 letters and numbers." : "64 letters and numbers."} error={f.fieldErrors.txHash}>
        <TextInput id="wallet-tx-hash" autoComplete="off" spellCheck={false} value={f.values.txHash} onChange={(e) => f.setValue("txHash", e.target.value.trim())} className="font-mono" {...errorProps("wallet-tx-hash", f.fieldErrors.txHash)} />
      </Field>
      <Field id="wallet-tx-from" label="Sent from (our hot wallet)" error={f.fieldErrors.fromAddress}>
        <TextInput id="wallet-tx-from" autoComplete="off" spellCheck={false} value={f.values.fromAddress} onChange={(e) => f.setValue("fromAddress", e.target.value.trim())} className="font-mono" {...errorProps("wallet-tx-from", f.fieldErrors.fromAddress)} />
      </Field>
    </Dialog>
  );
}
