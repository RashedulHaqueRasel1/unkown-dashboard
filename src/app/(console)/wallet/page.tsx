import type { Metadata } from "next";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ErrorState } from "@/components/ui";
import { WalletUnlock } from "@/components/wallet/WalletUnlock";
import { WalletView } from "@/components/wallet/WalletView";
import { getWalletOverview } from "@/lib/api/wallet-data";
import { requestTime } from "@/lib/utils/clock";

export const metadata: Metadata = { title: "Wallet" };

/**
 * Our Tron USDT wallets (addresses only), the money check, and approved
 * withdrawals to send with TronLink. Locked behind the authenticator code,
 * 10 minutes at a time.
 */
export default function WalletPage() {
  return <SignedIn area="admin" permission="wallet.manage">{() => <Wallet />}</SignedIn>;
}

async function Wallet() {
  const [res, now] = await Promise.all([getWalletOverview(), requestTime()]);
  const locked = !res.ok && res.error.code === "wallet_locked";
  return (
    <ConsolePage>
      <PageHeader title="Wallet" meta="The platform's USDT on Tron: hot wallets for deposits and withdrawals, a cold wallet for the rest. Deposits are matched by themselves; withdrawals are sent by an admin in TronLink." />
      <div className="mt-6">
        {res.ok ? (
          <WalletView data={res.data} now={now} />
        ) : locked ? (
          <WalletUnlock />
        ) : (
          <ErrorState title="The wallets didn't load" message={res.error.message} />
        )}
      </div>
    </ConsolePage>
  );
}
