"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { addWallet, autoSendWithdrawal, cancelSigning, disableWallet, lockWallet, recordBroadcast, setWalletDeposits, startSigning, unlockWallet } from "@/actions/wallet/wallet";
import { useDialogForm } from "@/hooks/shared/useForm";
import { useForm } from "@/hooks/shared/useForm";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { useStepUpForm } from "@/hooks/shared/useStepUpForm";
import { emptyNewWallet } from "@/lib/wallet/form";
import { networkName, networkOf, transferMatches, tronLinkError, type TronWebLike } from "@/lib/wallet/tronlink";
import type { AutoSendResult, AwaitingSignature, ChainNetwork, ManualTxValues, NewWalletValues, TreasuryWallet } from "@/types/wallet";

/** The authenticator code that opens the Wallet page for 10 minutes. */
export function useWalletUnlock() {
  return useForm(useCallback((v: { code: string }) => unlockWallet(v.code), []), { code: "" });
}

/** Re-read the page when anything changes on the platform (the staff stream), and every 15 seconds anyway. */
export const WALLET_REFRESH_MS = 15_000;
const DEBOUNCE_MS = 800;

export function useWalletLive() {
  const router = useRouter();
  useEffect(() => {
    let debounce = 0;
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const signal = () => {
      window.clearTimeout(debounce);
      debounce = window.setTimeout(refresh, DEBOUNCE_MS);
    };
    const source = typeof EventSource === "undefined" ? null : new EventSource("/api/live");
    source?.addEventListener("change", signal);
    const timer = window.setInterval(refresh, WALLET_REFRESH_MS);
    return () => {
      source?.close();
      window.clearTimeout(debounce);
      window.clearInterval(timer);
    };
  }, [router]);
}

/**
 * Adding and turning off addresses (2-step code and a reason, every admin is
 * emailed), deposits on or off per hot wallet, and locking the page. One set
 * of dialogs for the page; a row's button only picks which wallet.
 */
export function useWalletAdmin() {
  const router = useRouter();
  const [notice, say] = useState<string | null>(null);
  const [target, setTarget] = useState<TreasuryWallet | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);
  // The TRON / BEP-20 tab: which addresses the table shows, and the network a new address starts on
  const [network, setNetwork] = useState<ChainNetwork>("TRC20");
  const { run: runDeposits, pending: switching } = useServerAction(setWalletDeposits);
  const { run: runLock, pending: locking } = useServerAction(lockWallet);

  const add = useStepUpForm(
    useCallback((v: NewWalletValues) => addWallet(v), []),
    emptyNewWallet(),
    {
      onSuccess: useCallback((w: TreasuryWallet) => {
        say(`Added ${w.label}. It turns on in 24 hours. Every admin got an email; if one of them didn't expect it, they can turn it off before then.`);
      }, []),
    },
  );

  const disable = useStepUpForm(
    useCallback((v: { reason: string }) => disableWallet(target?.id ?? "", v.reason), [target]),
    { reason: "" },
    { onSuccess: useCallback((w: TreasuryWallet) => say(`${w.label} is off. Investors won't see it again, and it can't be turned back on.`), []) },
  );
  const { open: openDisable } = disable;
  const { open: openAdd, setValue: setAddValue } = add;

  const toggleDeposits = useCallback(
    async (w: TreasuryWallet) => {
      say(null);
      setRowError(null);
      const res = await runDeposits(w.id, !w.depositsOn);
      if (!res.ok) {
        setRowError(res.error.message);
        return;
      }
      say(res.data.depositsOn ? `${w.label} takes deposits again.` : `${w.label} no longer takes new deposits. Open deposit requests on it were cancelled.`);
      router.refresh();
    },
    [runDeposits, router],
  );

  const lock = useCallback(async () => {
    await runLock();
    router.refresh();
  }, [runLock, router]);

  return {
    notice,
    rowError,
    add: {
      ...add,
      open: useCallback(() => {
        say(null);
        openAdd();
        setAddValue("network", network);
      }, [openAdd, setAddValue, network]),
    },
    disable: {
      ...disable,
      target,
      open: useCallback(
        (w: TreasuryWallet) => {
          say(null);
          setTarget(w);
          openDisable();
        },
        [openDisable],
      ),
    },
    network,
    setNetwork,
    toggleDeposits,
    switching,
    lock,
    locking,
  };
}

/** What the admin reads after "Send again". */
export function autoSendMessage(r: AutoSendResult): string {
  return r.sent ? `Sent (transaction ${r.txHash}). It completes by itself once the chain confirms it.` : `Not sent: ${r.message}`;
}

/**
 * An approved withdrawal the server didn't send (over a limit, no payout key,
 * low gas): "Send again" asks the server to send it with the payout key, with
 * a fresh 2-step code; "Enter TXID" records one sent by hand from any of our
 * hot wallets on that network. Either way it completes only when the chain
 * shows exactly that transfer.
 */
export function useWithdrawalSend() {
  const router = useRouter();
  const [target, setTarget] = useState<AwaitingSignature | null>(null);
  const [notice, say] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);

  const again = useStepUpForm(
    useCallback(() => autoSendWithdrawal(target?.id ?? ""), [target]),
    {},
    {
      onSuccess: useCallback(
        (r: AutoSendResult) => {
          if (r.sent) say(autoSendMessage(r));
          else setFailed(autoSendMessage(r));
          router.refresh();
        },
        [router],
      ),
    },
  );

  const manual = useDialogForm(
    useCallback((v: ManualTxValues) => recordBroadcast(target?.id ?? "", v.txHash, v.fromAddress, target?.network ?? "TRC20"), [target]),
    { txHash: "", fromAddress: "" },
    {
      onSuccess: useCallback(() => {
        say("Saved. It completes by itself once the chain shows exactly that transfer.");
        router.refresh();
      }, [router]),
    },
  );
  const { open: openAgain } = again;
  const { open: openManual } = manual;

  const pick = useCallback((w: AwaitingSignature) => {
    say(null);
    setFailed(null);
    setTarget(w);
  }, []);

  return {
    target,
    notice,
    failed,
    again: {
      ...again,
      open: useCallback(
        (w: AwaitingSignature) => {
          pick(w);
          openAgain();
        },
        [pick, openAgain],
      ),
    },
    manual: {
      ...manual,
      open: useCallback(
        (w: AwaitingSignature) => {
          pick(w);
          openManual();
        },
        [pick, openManual],
      ),
    },
  };
}

type Step = "idle" | "preparing" | "connecting" | "confirming" | "saving";

const STEP_TEXT: Record<Step, string> = {
  idle: "",
  preparing: "Getting the amount and address…",
  connecting: "Connecting to TronLink…",
  confirming: "Check the amount and address in TronLink, then press Confirm there.",
  saving: "Sent. Saving the transaction ID…",
};

type TronLinkWindow = Window & { tronWeb?: TronWebLike; tronLink?: { tronWeb?: TronWebLike; request?: (a: { method: string }) => Promise<unknown> } };

/** TronLink's tronWeb once the admin lets the page connect, or null when TronLink isn't there. */
async function connectTronLink(w: TronLinkWindow): Promise<TronWebLike | null> {
  if (w.tronLink?.request) {
    try {
      await w.tronLink.request({ method: "tron_requestAccounts" });
    } catch {
      // An older TronLink has no request(): its tronWeb is enough
    }
  }
  return w.tronLink?.tronWeb ?? w.tronWeb ?? null;
}

/**
 * Sending an approved withdrawal with TronLink (path A). The API says what to
 * send and holds it for this admin for 10 minutes; TronLink builds the
 * transfer, which is checked against that before the admin signs. The
 * transaction ID goes back to the API; it is completed only when the chain
 * shows exactly that transfer.
 */
export function useTronLinkSend(env: { win?: () => TronLinkWindow } = {}) {
  const router = useRouter();
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { run: runStart } = useServerAction(startSigning);
  const { run: runCancel } = useServerAction(cancelSigning);
  const { run: runRecord } = useServerAction(recordBroadcast);
  const getWindow = env.win;

  const send = useCallback(
    async (w: AwaitingSignature) => {
      setSendingId(w.id);
      setError(null);
      setNotice(null);
      const stop = async (message: string, release: boolean) => {
        if (release) await runCancel(w.id);
        setError(message);
        setStep("idle");
        setSendingId(null);
      };

      setStep("preparing");
      const plan = await runStart(w.id);
      if (!plan.ok) return stop(plan.error.message, false);

      setStep("connecting");
      const tronWeb = await connectTronLink(getWindow ? getWindow() : (window as TronLinkWindow));
      const from = tronWeb?.defaultAddress?.base58 || "";
      if (!tronWeb || !from) return stop("Open TronLink in this browser, unlock it, and let this page connect. Then try again.", true);
      const on = networkOf(tronWeb.fullNode?.host);
      if (on !== plan.data.network) return stop(`TronLink is on ${networkName(on)}. Switch it to ${networkName(plan.data.network)} and try again.`, true);
      const allowed = plan.data.fromAddresses.find((a) => a.address === from);
      if (!allowed) {
        const list = plan.data.fromAddresses.map((a) => a.label).join(", ") || "none yet";
        return stop(`TronLink's account (${from}) isn't one of our active hot wallets (${list}). Switch account in TronLink.`, true);
      }

      let txid = "";
      try {
        const built = await tronWeb.transactionBuilder.triggerSmartContract(
          plan.data.usdtContract,
          "transfer(address,uint256)",
          { feeLimit: plan.data.feeLimitSun },
          [
            { type: "address", value: plan.data.to },
            { type: "uint256", value: plan.data.amountUnits },
          ],
          from,
        );
        if (!built.result?.result || !transferMatches(built.transaction, plan.data, from, (a) => tronWeb.address.toHex(a))) {
          return stop("TronLink built a different transfer than the one approved. Nothing was sent.", true);
        }
        setStep("confirming");
        const signed = await tronWeb.trx.sign(built.transaction!);
        const sent = await tronWeb.trx.sendRawTransaction(signed);
        if (!sent.result || !sent.txid) return stop(tronLinkError(sent.message ?? sent.code ?? ""), true);
        txid = sent.txid;
      } catch (e) {
        return stop(tronLinkError(e), true);
      }

      setStep("saving");
      const saved = await runRecord(w.id, txid, from);
      setStep("idle");
      setSendingId(null);
      if (!saved.ok) {
        // The money is on its way: never send it again. The chain check still finds it by address and amount.
        setError(`Sent on chain (transaction ${txid}), but saving it failed: ${saved.error.message} Don't send it again; the chain check will match it.`);
        return;
      }
      setNotice(`Sent from ${allowed.label}. It completes by itself once the chain confirms it, usually within a minute.`);
      router.refresh();
    },
    [runStart, runCancel, runRecord, getWindow, router],
  );

  return { send, sendingId, step, stepText: STEP_TEXT[step], error, notice, busy: sendingId !== null };
}
