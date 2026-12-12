import { addWallet, autoSendWithdrawal, cancelSigning, disableWallet, lockWallet, recordBroadcast, setWalletDeposits, startSigning, unlockWallet } from "@/actions/wallet/wallet";
import { clearWalletToken, saveWalletToken } from "@/lib/api/cookies";
import { isApiConfigured } from "@/lib/api/config";
import { apiMock, useApiMock } from "@/test/api-mock";
import { HOT, TXID, makeAwaiting, makeSignPlan, makeTreasuryWallet } from "@/test/wallet-factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));
jest.mock("@/lib/api/cookies", () => ({
  readStepUpToken: jest.fn(async () => "stp_1"),
  readWalletToken: jest.fn(async () => "wlt_1"),
  saveWalletToken: jest.fn(),
  clearWalletToken: jest.fn(),
}));

beforeEach(() => jest.mocked(isApiConfigured).mockReturnValue(true));

describe("unlock and lock", () => {
  useApiMock();

  it("keeps the token in a cookie and tells the browser only when it ends", async () => {
    apiMock.succeedsWith({ walletToken: "wlt_9", expiresAt: "2026-12-10T10:10:00Z" });
    await expect(unlockWallet("123456")).resolves.toEqual({ ok: true, data: { expiresAt: "2026-12-10T10:10:00Z" } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/treasury-wallets/unlock", method: "POST", data: { code: "123456" } });
    expect(saveWalletToken).toHaveBeenCalledWith("wlt_9", "2026-12-10T10:10:00Z");

    await expect(lockWallet()).resolves.toEqual({ ok: true, data: null });
    expect(clearWalletToken).toHaveBeenCalled();
  });

  it("checks the code first and explains a wrong one", async () => {
    const calls = apiMock.callCount();
    await expect(unlockWallet("12")).resolves.toMatchObject({ ok: false, error: { fields: { code: expect.any(String) } } });
    expect(apiMock.callCount()).toBe(calls);
    apiMock.failsWith({ code: "invalid_code", attemptsLeft: 2 }, 401);
    await expect(unlockWallet("000000")).resolves.toMatchObject({ ok: false, error: { message: expect.stringMatching(/2 tries left/) } });
    jest.mocked(isApiConfigured).mockReturnValue(false);
    await expect(unlockWallet("123456")).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
  });
});

describe("addresses", () => {
  useApiMock();
  const values = { label: " Hot 2 ", network: "TRC20" as const, address: ` ${HOT} `, kind: "hot" as const, reason: " Second hot wallet. " };

  it("adds an address with a code and the unlock token", async () => {
    apiMock.succeedsWith(makeTreasuryWallet({ status: "pending" }));
    await expect(addWallet(values)).resolves.toMatchObject({ ok: true, data: { status: "pending" } });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/admin/treasury-wallets/wallets",
      method: "POST",
      data: { label: "Hot 2", network: "TRC20", address: HOT, kind: "hot", reason: "Second hot wallet." },
      stepUpToken: "stp_1",
      walletToken: "wlt_1",
    });
  });

  it("checks every field before the API", async () => {
    const calls = apiMock.callCount();
    await expect(addWallet({ label: "", network: "TRC20", address: "0xabc", kind: "warm" as never, reason: "" })).resolves.toMatchObject({
      error: { fields: { label: expect.any(String), address: expect.any(String), kind: expect.any(String), reason: expect.any(String) } },
    });
    await expect(addWallet({ ...values, network: "BEP20" })).resolves.toMatchObject({ error: { fields: { address: expect.stringMatching(/BEP-20/) } } });
    await expect(addWallet({ ...values, network: "ERC20" as never })).resolves.toMatchObject({ error: { fields: { network: expect.any(String) } } });
    await expect(addWallet(null as never)).resolves.toMatchObject({ ok: false });
    await expect(disableWallet("tw_1", "")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(disableWallet("", "Lost the phone.")).resolves.toMatchObject({ error: { code: "not_found" } });
    await expect(setWalletDeposits("", true)).resolves.toMatchObject({ error: { code: "not_found" } });
    expect(apiMock.callCount()).toBe(calls);
  });

  it("turns an address off, and deposits on or off", async () => {
    apiMock.succeedsWith(makeTreasuryWallet({ status: "disabled" }));
    await disableWallet("tw 1", " Lost the phone. ");
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/admin/treasury-wallets/wallets/tw%201/disable", data: { reason: "Lost the phone." }, stepUpToken: "stp_1", walletToken: "wlt_1" });
    apiMock.succeedsWith(makeTreasuryWallet({ depositsOn: false }));
    await setWalletDeposits("tw_1", false);
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/treasury-wallets/wallets/tw_1/deposits", method: "POST", data: { on: false }, walletToken: "wlt_1" });
    apiMock.failsWith({ code: "duplicate_address" }, 409);
    await expect(addWallet(values)).resolves.toMatchObject({ error: { message: "This address is already on the list." } });
  });
});

describe("sending with TronLink", () => {
  useApiMock();

  it("starts, cancels and records a send", async () => {
    apiMock.succeedsWith(makeSignPlan());
    await expect(startSigning("wd_1")).resolves.toMatchObject({ ok: true, data: { amountUnits: "49000000" } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/treasury-wallets/withdrawals/wd_1/sign-start", method: "POST", data: {}, walletToken: "wlt_1" });
    apiMock.succeedsWith(null, 204);
    await expect(cancelSigning("wd_1")).resolves.toEqual({ ok: true, data: null });
    apiMock.succeedsWith(makeAwaiting({ state: "sent", txHash: TXID }));
    await expect(recordBroadcast("wd_1", ` ${TXID} `, HOT)).resolves.toMatchObject({ ok: true, data: { state: "sent" } });
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/admin/treasury-wallets/withdrawals/wd_1/broadcast", data: { txHash: TXID, fromAddress: HOT } });
  });

  it("refuses bad ids, transaction ids and addresses", async () => {
    const calls = apiMock.callCount();
    await expect(startSigning("")).resolves.toMatchObject({ error: { code: "not_found" } });
    await expect(cancelSigning("")).resolves.toMatchObject({ error: { code: "not_found" } });
    await expect(recordBroadcast("", TXID, HOT)).resolves.toMatchObject({ error: { code: "not_found" } });
    await expect(recordBroadcast("wd_1", "abc", HOT)).resolves.toMatchObject({ error: { fields: { txHash: expect.any(String) } } });
    await expect(recordBroadcast("wd_1", TXID, "0x1")).resolves.toMatchObject({ error: { fields: { fromAddress: expect.any(String) } } });
    expect(apiMock.callCount()).toBe(calls);
    apiMock.failsWith({ code: "being_signed" }, 409);
    await expect(startSigning("wd_1")).resolves.toMatchObject({ error: { message: expect.stringMatching(/Another admin/) } });
  });

  it("records a BEP-20 send by hand", async () => {
    const from = "0x" + "b".repeat(40);
    const calls = apiMock.callCount();
    await expect(recordBroadcast("wd_1", TXID, HOT, "BEP20")).resolves.toMatchObject({ error: { fields: { fromAddress: expect.stringMatching(/BEP-20/) } } });
    expect(apiMock.callCount()).toBe(calls);
    apiMock.succeedsWith(makeAwaiting({ network: "BEP20", state: "sent", txHash: "0x" + TXID }));
    await expect(recordBroadcast("wd_1", "0x" + TXID, from, "BEP20")).resolves.toMatchObject({ ok: true, data: { network: "BEP20" } });
    expect(apiMock.lastCall()).toMatchObject({ data: { txHash: "0x" + TXID, fromAddress: from } });
  });
});

describe("Send again (server sends with the payout key)", () => {
  useApiMock();

  it("asks the server to send, with a code, and reads both answers", async () => {
    apiMock.succeedsWith({ sent: true, txHash: TXID });
    await expect(autoSendWithdrawal("wd_1")).resolves.toEqual({ ok: true, data: { sent: true, txHash: TXID } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/treasury-wallets/withdrawals/wd_1/auto-send", method: "POST", data: {}, stepUpToken: "stp_1", walletToken: "wlt_1" });
    apiMock.succeedsWith({ sent: false, reason: "over_limit", message: "Over the $5,000.00 limit." });
    await expect(autoSendWithdrawal("wd_1")).resolves.toEqual({ ok: true, data: { sent: false, reason: "over_limit", message: "Over the $5,000.00 limit." } });
    apiMock.succeedsWith({ sent: false });
    await expect(autoSendWithdrawal("wd_1")).resolves.toMatchObject({ ok: true, data: { sent: false, reason: "unknown" } });
    apiMock.succeedsWith({ sent: true });
    await expect(autoSendWithdrawal("wd_1")).resolves.toMatchObject({ ok: false });
    apiMock.succeedsWith({ nope: 1 });
    await expect(autoSendWithdrawal("wd_1")).resolves.toMatchObject({ ok: false });
    await expect(autoSendWithdrawal("")).resolves.toMatchObject({ error: { code: "not_found" } });
  });
});
