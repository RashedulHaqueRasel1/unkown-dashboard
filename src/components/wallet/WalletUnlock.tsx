"use client";

import { useWalletUnlock } from "@/hooks/wallet/useWallet";
import { Button, CodeInput, Panel } from "@/components/ui";

/** The Wallet page is locked until the admin enters their authenticator code; it locks again after 10 minutes. */
export function WalletUnlock({ reason }: { reason?: string | null }) {
  const f = useWalletUnlock();
  const error = f.fieldErrors.code ?? f.error;
  return (
    <Panel title="Enter your code to open the wallets" className="max-w-lg">
      <form onSubmit={f.submit} className="flex flex-col gap-4">
        <p className="text-sm text-ink-700">
          {reason ?? "This page shows where the platform's USDT is and sends withdrawals. It asks for the code from your authenticator app every time, and locks itself after 10 minutes."}
        </p>
        <CodeInput id="wallet-code" label="Code from your authenticator app" value={f.values.code} onChange={(code) => f.setValue("code", code)} invalid={Boolean(error)} describedBy={error ? "wallet-code-error" : undefined} />
        {error && (
          <p id="wallet-code-error" className="text-[13px] font-medium text-danger-700">
            {error}
          </p>
        )}
        <div>
          <Button type="submit" tone="primary" busy={f.pending} busyLabel="Checking…" className="min-h-11">
            Open wallets
          </Button>
        </div>
      </form>
    </Panel>
  );
}
