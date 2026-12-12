/** @jest-environment jsdom */
import { confirmStepUp } from "@/actions/auth/step-up";
import { addWallet, autoSendWithdrawal, cancelSigning, disableWallet, lockWallet, recordBroadcast, setWalletDeposits, startSigning, unlockWallet } from "@/actions/wallet/wallet";
import { WALLET_REFRESH_MS, autoSendMessage, useTronLinkSend, useWalletAdmin, useWalletLive, useWalletUnlock, useWithdrawalSend } from "@/hooks/wallet/useWallet";
import { makeApiError } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";
import { HOT, TO, TXID, USDT, makeAwaiting, makeSignPlan, makeTreasuryWallet } from "@/test/wallet-factories";

jest.mock("@/actions/wallet/wallet", () => ({
  unlockWallet: jest.fn(),
  lockWallet: jest.fn(),
  addWallet: jest.fn(),
  disableWallet: jest.fn(),
  setWalletDeposits: jest.fn(),
  startSigning: jest.fn(),
  cancelSigning: jest.fn(),
  recordBroadcast: jest.fn(),
  autoSendWithdrawal: jest.fn(),
}));
jest.mock("@/actions/auth/step-up", () => ({ confirmStepUp: jest.fn() }));

const router = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

const ok = <T,>(data: T) => ({ ok: true as const, data });
const fail = (code: string, message = "No.") => ({ ok: false as const, error: makeApiError({ code, message, status: 409 }) });
const stepUp = fail("step_up_required");

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(confirmStepUp).mockResolvedValue(ok({ expiresAt: new Date(Date.now() + 5 * 60_000).toISOString() }));
});

describe("useWalletUnlock", () => {
  it("sends the code and refreshes the page", async () => {
    jest.mocked(unlockWallet).mockResolvedValue(ok({ expiresAt: "2026-12-10T10:10:00Z" }));
    const { result } = renderHook(() => useWalletUnlock());
    act(() => result.current.setValue("code", "123456"));
    await act(() => result.current.submit());
    expect(unlockWallet).toHaveBeenCalledWith("123456");
    expect(router.refresh).toHaveBeenCalled();
  });
});

describe("useWalletLive", () => {
  it("refreshes on a signal and every 15 seconds, and stops when the page closes", () => {
    jest.useFakeTimers();
    const listeners: Record<string, () => void> = {};
    const close = jest.fn();
    (globalThis as { EventSource?: unknown }).EventSource = jest.fn(() => ({ addEventListener: (n: string, f: () => void) => (listeners[n] = f), close }));
    const { unmount } = renderHook(() => useWalletLive());
    listeners.change();
    jest.advanceTimersByTime(1000);
    expect(router.refresh).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(WALLET_REFRESH_MS);
    expect(router.refresh).toHaveBeenCalledTimes(2);
    unmount();
    expect(close).toHaveBeenCalled();
    delete (globalThis as { EventSource?: unknown }).EventSource;
    renderHook(() => useWalletLive()).unmount();
    jest.useRealTimers();
  });
});

describe("useWalletAdmin", () => {
  it("adds an address after a code", async () => {
    jest.mocked(addWallet).mockResolvedValueOnce(stepUp).mockResolvedValue(ok(makeTreasuryWallet({ label: "Hot 2", status: "pending" })));
    const { result } = renderHook(() => useWalletAdmin());
    act(() => result.current.add.open());
    act(() => result.current.add.setValue("label", "Hot 2"));
    await act(() => result.current.add.submit());
    expect(result.current.add.askingCode).toBe(true);
    act(() => result.current.add.setCode("123456"));
    await act(() => result.current.add.submit());
    expect(addWallet).toHaveBeenCalledTimes(2);
    expect(result.current.notice).toMatch(/Added Hot 2\. It turns on in 24 hours/);
  });

  it("starts a new address on the network tab that is open", async () => {
    const { result } = renderHook(() => useWalletAdmin());
    expect(result.current.network).toBe("TRC20");
    act(() => result.current.setNetwork("BEP20"));
    act(() => result.current.add.open());
    expect(result.current.add.values.network).toBe("BEP20");
  });

  it("turns off the wallet that was picked", async () => {
    jest.mocked(disableWallet).mockResolvedValue(ok(makeTreasuryWallet({ status: "disabled" })));
    const { result } = renderHook(() => useWalletAdmin());
    act(() => result.current.disable.open(makeTreasuryWallet({ id: "tw_7" })));
    expect(result.current.disable.target?.id).toBe("tw_7");
    act(() => result.current.disable.setValue("reason", "Phone lost."));
    await act(() => result.current.disable.submit());
    expect(disableWallet).toHaveBeenCalledWith("tw_7", "Phone lost.");
    expect(result.current.notice).toMatch(/is off/);
  });

  it("switches deposits, shows a failure, and locks", async () => {
    jest.mocked(setWalletDeposits).mockResolvedValueOnce(ok(makeTreasuryWallet({ depositsOn: false }))).mockResolvedValueOnce(ok(makeTreasuryWallet({ depositsOn: true }))).mockResolvedValueOnce(fail("not_found", "Gone."));
    jest.mocked(lockWallet).mockResolvedValue(ok(null));
    const { result } = renderHook(() => useWalletAdmin());
    await act(() => result.current.toggleDeposits(makeTreasuryWallet()));
    expect(setWalletDeposits).toHaveBeenLastCalledWith("tw_1", false);
    expect(result.current.notice).toMatch(/no longer takes new deposits/);
    await act(() => result.current.toggleDeposits(makeTreasuryWallet({ depositsOn: false })));
    expect(result.current.notice).toMatch(/takes deposits again/);
    await act(() => result.current.toggleDeposits(makeTreasuryWallet()));
    expect(result.current.rowError).toBe("Gone.");
    await act(() => result.current.lock());
    expect(lockWallet).toHaveBeenCalled();
    expect(router.refresh).toHaveBeenCalled();
  });
});

describe("useTronLinkSend", () => {
  const hex: Record<string, string> = { [TO]: `41${"1".repeat(40)}`, [USDT]: `41${"2".repeat(40)}`, [HOT]: `41${"3".repeat(40)}` };
  const goodData = `a9059cbb${"0".repeat(24)}${"1".repeat(40)}${(49_000_000).toString(16).padStart(64, "0")}`;

  function fakeTronLink(over: { host?: string; from?: string | false; data?: string; built?: boolean; sent?: { result?: boolean; txid?: string; message?: string }; signThrows?: unknown; noRequest?: boolean } = {}) {
    const tronWeb = {
      defaultAddress: { base58: over.from ?? HOT },
      fullNode: { host: over.host ?? "https://nile.trongrid.io" },
      address: { toHex: (a: string) => hex[a] ?? "41" },
      transactionBuilder: {
        triggerSmartContract: jest.fn(async () => ({
          result: { result: over.built ?? true },
          transaction: { txID: TXID, raw_data: { contract: [{ parameter: { value: { data: over.data ?? goodData, owner_address: hex[HOT], contract_address: hex[USDT] } } }] } },
        })),
      },
      trx: {
        sign: jest.fn(async (tx: unknown) => {
          if (over.signThrows) throw over.signThrows;
          return tx;
        }),
        sendRawTransaction: jest.fn(async () => over.sent ?? { result: true, txid: TXID }),
      },
    };
    const request = jest.fn(async () => {
      throw new Error("old TronLink");
    });
    return { tronWeb, win: () => ({ tronLink: over.noRequest ? undefined : { tronWeb, request } }) as never, request };
  }

  beforeEach(() => {
    jest.mocked(startSigning).mockResolvedValue(ok(makeSignPlan()));
    jest.mocked(cancelSigning).mockResolvedValue(ok(null));
    jest.mocked(recordBroadcast).mockResolvedValue(ok(makeAwaiting({ state: "sent", txHash: TXID })));
  });

  it("checks the transfer, has the admin sign, and records the transaction", async () => {
    const t = fakeTronLink();
    const { result } = renderHook(() => useTronLinkSend({ win: t.win }));
    await act(() => result.current.send(makeAwaiting()));
    expect(t.tronWeb.transactionBuilder.triggerSmartContract).toHaveBeenCalledWith(USDT, "transfer(address,uint256)", { feeLimit: 100000000 }, [{ type: "address", value: TO }, { type: "uint256", value: "49000000" }], HOT);
    expect(t.tronWeb.trx.sign).toHaveBeenCalled();
    expect(recordBroadcast).toHaveBeenCalledWith("wd_1", TXID, HOT);
    expect(result.current.notice).toMatch(/Sent from Hot 1/);
    expect(result.current.busy).toBe(false);
    expect(cancelSigning).not.toHaveBeenCalled();
  });

  it("stops before signing when something is off, and lets others send it", async () => {
    const cases: [Parameters<typeof fakeTronLink>[0], RegExp][] = [
      [{ from: false }, /Open TronLink/],
      [{ host: "https://api.trongrid.io" }, /Tron Mainnet\. Switch it to Nile/],
      [{ from: TO }, /isn't one of our active hot wallets \(Hot 1\)/],
      [{ data: goodData.replace(/1/g, "9") }, /different transfer/],
      [{ built: false }, /different transfer/],
      [{ signThrows: new Error("Confirmation declined by user") }, /cancelled/],
      [{ sent: { result: false, message: "BANDWIDTH_ERROR" } }, /TRX/],
    ];
    for (const [over, message] of cases) {
      jest.mocked(cancelSigning).mockClear();
      const t = fakeTronLink(over);
      const { result } = renderHook(() => useTronLinkSend({ win: t.win }));
      await act(() => result.current.send(makeAwaiting()));
      expect(result.current.error).toMatch(message);
      expect(cancelSigning).toHaveBeenCalledWith("wd_1");
    }
    expect(recordBroadcast).not.toHaveBeenCalled();
  });

  it("explains an empty hot wallet list, and a refused start", async () => {
    jest.mocked(startSigning).mockResolvedValueOnce(ok(makeSignPlan({ fromAddresses: [] })));
    const t = fakeTronLink({ noRequest: true });
    const { result } = renderHook(() => useTronLinkSend({ win: t.win }));
    await act(() => result.current.send(makeAwaiting()));
    expect(result.current.error).toMatch(/Open TronLink/);

    jest.mocked(startSigning).mockResolvedValueOnce(ok(makeSignPlan({ fromAddresses: [] })));
    const withRequest = fakeTronLink({ from: TO });
    const r2 = renderHook(() => useTronLinkSend({ win: withRequest.win }));
    await act(() => r2.result.current.send(makeAwaiting()));
    expect(r2.result.current.error).toMatch(/\(none yet\)/);

    jest.mocked(startSigning).mockResolvedValueOnce(fail("being_signed", "Arif is sending this one right now."));
    await act(() => result.current.send(makeAwaiting()));
    expect(result.current.error).toBe("Arif is sending this one right now.");
  });

  it("warns never to send twice when saving the transaction fails", async () => {
    jest.mocked(recordBroadcast).mockResolvedValue(fail("network_error", "We couldn't reach our servers."));
    const t = fakeTronLink();
    const { result } = renderHook(() => useTronLinkSend({ win: t.win }));
    await act(() => result.current.send(makeAwaiting()));
    expect(result.current.error).toMatch(new RegExp(`Sent on chain \\(transaction ${TXID}\\).*Don't send it again`));
    expect(cancelSigning).not.toHaveBeenCalled();
  });

  it("uses the page's own TronLink by default", async () => {
    const t = fakeTronLink();
    (window as unknown as { tronWeb: unknown }).tronWeb = t.tronWeb;
    const { result } = renderHook(() => useTronLinkSend());
    await act(() => result.current.send(makeAwaiting()));
    expect(result.current.notice).toMatch(/Sent/);
    delete (window as unknown as { tronWeb?: unknown }).tronWeb;
  });
});

describe("useWithdrawalSend", () => {
  it("sends again after a code, and says when the server didn't", async () => {
    jest
      .mocked(autoSendWithdrawal)
      .mockResolvedValueOnce(stepUp)
      .mockResolvedValueOnce(ok({ sent: true as const, txHash: TXID }))
      .mockResolvedValueOnce(ok({ sent: false as const, reason: "over_limit", message: "Over the limit." }));
    const { result } = renderHook(() => useWithdrawalSend());
    act(() => result.current.again.open(makeAwaiting()));
    expect(result.current.target?.id).toBe("wd_1");
    await act(() => result.current.again.submit());
    expect(result.current.again.askingCode).toBe(true);
    act(() => result.current.again.setCode("123456"));
    await act(() => result.current.again.submit());
    expect(autoSendWithdrawal).toHaveBeenLastCalledWith("wd_1");
    expect(result.current.notice).toMatch(/^Sent \(transaction a+\)/);
    expect(router.refresh).toHaveBeenCalled();

    act(() => result.current.again.open(makeAwaiting()));
    expect(result.current.notice).toBeNull();
    await act(() => result.current.again.submit());
    expect(result.current.failed).toBe("Not sent: Over the limit.");
  });

  it("records a TXID sent by hand on the withdrawal's network", async () => {
    jest.mocked(recordBroadcast).mockResolvedValue(ok(makeAwaiting({ state: "sent" })));
    const { result } = renderHook(() => useWithdrawalSend());
    act(() => result.current.manual.open(makeAwaiting({ network: "BEP20" })));
    act(() => result.current.manual.setValue("txHash", "0x" + TXID));
    act(() => result.current.manual.setValue("fromAddress", "0x" + "b".repeat(40)));
    await act(() => result.current.manual.submit());
    expect(recordBroadcast).toHaveBeenCalledWith("wd_1", "0x" + TXID, "0x" + "b".repeat(40), "BEP20");
    expect(result.current.notice).toMatch(/^Saved/);
  });

  it("sends nothing without a pick", async () => {
    jest.mocked(autoSendWithdrawal).mockResolvedValue(fail("not_found"));
    jest.mocked(recordBroadcast).mockResolvedValue(fail("not_found"));
    const { result } = renderHook(() => useWithdrawalSend());
    await act(() => result.current.again.submit());
    await act(() => result.current.manual.submit());
    expect(autoSendWithdrawal).toHaveBeenCalledWith("");
    expect(recordBroadcast).toHaveBeenCalledWith("", "", "", "TRC20");
    expect(autoSendMessage({ sent: false, reason: "no_key", message: "No key." })).toBe("Not sent: No key.");
  });
});
