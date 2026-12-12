import { findDepositByRef, matchDeposit, reverseDeposit } from "@/actions/money/deposits";
import { approveWithdrawal, approveWithdrawals, holdWithdrawal, rejectWithdrawal, releaseWithdrawalHold } from "@/actions/money/withdrawals";
import { updateNetwork } from "@/actions/settings/networks";
import { networkInput } from "@/lib/settings/networks";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeDeposit, makeNetworkSetting, makeWithdrawal } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: () => true }));
jest.mock("@/lib/api/cookies", () => ({ readStepUpToken: jest.fn(async () => "stp_1") }));

const HASH = `0x${"ab".repeat(32)}`;
const notFound = { ok: false, error: { code: "not_found" } };

describe("deposit actions", () => {
  useApiMock();

  it("matches a deposit by hand, with a code and a key", async () => {
    apiMock.succeedsWith(makeDeposit({ matchedBy: { kind: "admin", id: "stf_1", name: "Arif", onBehalfOf: null } }));
    const input = { txHash: ` ${HASH} `, asset: "USDT", network: "ERC20", investorId: "inv_1", reason: " Sent by email. " };
    await expect(matchDeposit(input, "key_1")).resolves.toMatchObject({ ok: true, data: { matchedBy: { name: "Arif" } } });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/admin/deposits/match",
      method: "POST",
      data: { txHash: HASH, asset: "USDT", network: "ERC20", investorId: "inv_1", reason: "Sent by email." },
      stepUpToken: "stp_1",
      idempotencyKey: "key_1",
    });
    const calls = apiMock.callCount();
    await expect(matchDeposit({ ...input, txHash: "nope", reason: "" }, "k")).resolves.toMatchObject({ error: { fields: { txHash: expect.any(String), reason: expect.any(String) } } });
    expect(apiMock.callCount()).toBe(calls);
  });

  it("explains a hash the provider doesn't have, or one already credited", async () => {
    const input = { txHash: HASH, asset: "USDT", network: "TRC20", investorId: "inv_1", reason: "x" };
    apiMock.failsWith({ code: "not_found_at_provider" }, 404);
    await expect(matchDeposit(input, "k")).resolves.toMatchObject({ error: { message: expect.stringMatching(/no transaction with this hash/) } });
    apiMock.failsWith({ code: "already_credited" }, 409);
    await expect(matchDeposit(input, "k")).resolves.toMatchObject({ error: { message: expect.stringMatching(/already credited/) } });
  });

  it("reverses a credited deposit, never below zero", async () => {
    apiMock.succeedsWith(makeDeposit({ adminStatus: "reversed", status: "reversed" }));
    await expect(reverseDeposit("dep_1", " Credited twice. ", "key_2")).resolves.toMatchObject({ ok: true, data: { adminStatus: "reversed" } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/deposits/dep_1/reverse", method: "POST", data: { reason: "Credited twice." }, stepUpToken: "stp_1", idempotencyKey: "key_2" });
    await expect(reverseDeposit("dep_1", "", "k")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(reverseDeposit("", "x", "k")).resolves.toMatchObject(notFound);
    apiMock.failsWith({ code: "insufficient_available" }, 409);
    await expect(reverseDeposit("dep_1", "x", "k")).resolves.toMatchObject({ error: { message: expect.stringMatching(/on hold/) } });
  });
});

describe("withdrawal actions", () => {
  useApiMock();

  it("approves one with a code and a key, the note optional", async () => {
    apiMock.succeedsWith(makeWithdrawal({ reviewStatus: "approved" }));
    await expect(approveWithdrawal("wd_1", "", "key_1")).resolves.toMatchObject({ ok: true, data: { reviewStatus: "approved" } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/withdrawals/wd_1/approve", method: "POST", data: {}, stepUpToken: "stp_1", idempotencyKey: "key_1" });
    await approveWithdrawal("wd_1", " Checked by phone. ", "key_2");
    expect(apiMock.lastCall().data).toEqual({ reason: "Checked by phone." });
    await expect(approveWithdrawal("wd_1", "x".repeat(501), "k")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(approveWithdrawal("", "", "k")).resolves.toMatchObject(notFound);
    apiMock.failsWith({ code: "not_awaiting_review" }, 409);
    await expect(approveWithdrawal("wd_1", "", "k")).resolves.toMatchObject({ error: { message: expect.stringMatching(/isn't waiting/) } });
  });

  it("approves several with one code", async () => {
    apiMock.succeedsWith({ results: [{ id: "wd_1", ok: true }, { id: "wd_2", ok: false, code: "alert_flag" }] });
    await expect(approveWithdrawals(["wd_1", "wd_2", ""], "", "key_3")).resolves.toMatchObject({ ok: true, data: [{ ok: true }, { ok: false, code: "alert_flag" }] });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/withdrawals/approve-batch", method: "POST", data: { ids: ["wd_1", "wd_2"] }, stepUpToken: "stp_1", idempotencyKey: "key_3" });
    const calls = apiMock.callCount();
    await expect(approveWithdrawals([], "", "k")).resolves.toMatchObject({ error: { fields: { ids: expect.any(String) } } });
    await expect(approveWithdrawals("wd_1" as never, "", "k")).resolves.toMatchObject({ error: { fields: { ids: expect.any(String) } } });
    await expect(approveWithdrawals(Array.from({ length: 51 }, (_, i) => `wd_${i}`), "", "k")).resolves.toMatchObject({ error: { fields: { ids: expect.stringMatching(/50/) } } });
    await expect(approveWithdrawals(["wd_1"], "x".repeat(501), "k")).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    expect(apiMock.callCount()).toBe(calls);
  });

  it("rejects with a reason the investor reads", async () => {
    apiMock.succeedsWith(makeWithdrawal({ reviewStatus: "rejected", rejectionReason: "We couldn't confirm the address." }));
    await rejectWithdrawal("wd_1", " We couldn't confirm the address. ", "key_4");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/withdrawals/wd_1/reject", method: "POST", data: { reason: "We couldn't confirm the address." }, idempotencyKey: "key_4" });
    await expect(rejectWithdrawal("wd_1", "", "k")).resolves.toMatchObject({ error: { fields: { reason: expect.stringMatching(/investor reads/) } } });
    await expect(rejectWithdrawal("", "x", "k")).resolves.toMatchObject(notFound);
  });

  it("holds with a staff note, and releases", async () => {
    apiMock.succeedsWith(makeWithdrawal({ reviewStatus: "on_hold", holdNote: "Calling them." }));
    await holdWithdrawal("wd_1", " Calling them. ");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/withdrawals/wd_1/hold", method: "POST", data: { note: "Calling them." } });
    await expect(holdWithdrawal("wd_1", "")).resolves.toMatchObject({ error: { fields: { note: expect.any(String) } } });
    await expect(holdWithdrawal("", "x")).resolves.toMatchObject(notFound);
    apiMock.succeedsWith(makeWithdrawal());
    await releaseWithdrawalHold("wd_1");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/withdrawals/wd_1/release-hold", method: "POST", data: {} });
    await expect(releaseWithdrawalHold("")).resolves.toMatchObject(notFound);
  });
});

describe("network setting action", () => {
  useApiMock();
  const current = makeNetworkSetting({ network: "BEP20" });

  it("sends only what changed, with a reason, asking for a code when the API wants one", async () => {
    apiMock.succeedsWith(makeNetworkSetting({ network: "BEP20", withdrawalsOpen: false }));
    await expect(updateNetwork(current, { ...networkInput(current), withdrawalsOpen: false, reason: " Network congested. " })).resolves.toMatchObject({ ok: true, data: { withdrawalsOpen: false } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/settings/networks/USDT/BEP20", method: "PUT", data: { withdrawalsOpen: false, reason: "Network congested." }, stepUpToken: "stp_1" });
  });

  it("refuses an unknown pair, bad fields and no change before calling", async () => {
    const calls = apiMock.callCount();
    await expect(updateNetwork(makeNetworkSetting({ network: "SOL" }), networkInput(current))).resolves.toMatchObject(notFound);
    await expect(updateNetwork(current, { ...networkInput(current), minDeposit: "x", reason: "" })).resolves.toMatchObject({ error: { fields: { minDepositCents: expect.any(String), reason: expect.any(String) } } });
    await expect(updateNetwork(current, { ...networkInput(current), reason: "x" })).resolves.toMatchObject({ error: { message: "Nothing has changed yet." } });
    expect(apiMock.callCount()).toBe(calls);
  });
});

describe("find a deposit by reference", () => {
  useApiMock();

  it("cleans the code, asks the API and decodes the answer", async () => {
    apiMock.succeedsWith({
  id: "dr_1",
  refCode: "482U1j3A62",
  investor: { id: "inv_1", name: "Ayesha" },
  asset: "USDT",
  network: "TRC20",
  address: "TJRabPrwbZy45sbavfcjinPJC18kjpRTv8",
  amountCents: 10000,
  status: "expired",
  createdAt: "2026-12-11T10:00:00.000Z",
  expiresAt: "2026-12-11T10:10:00.000Z",
  lastTxHash: "ab".repeat(32),
  submitTries: 2,
  failCode: "needs_review",
  review: { id: "un_1", status: "unmatched", claimNote: "Same address, amount and time as: ref Q7wz9K2p (dr_2).", amountCents: 10000, receivedAt: "2026-12-11T10:05:00.000Z" },
  others: [{ id: "dr_2", refCode: "Q7wz9K2p", investor: { id: "inv_2", name: "Rafi" }, status: "open", createdAt: "2026-12-11T10:01:00.000Z" }],
});
    await expect(findDepositByRef(" 482U 1j3A-62 ")).resolves.toMatchObject({
      ok: true,
      data: { refCode: "482U1j3A62", paidAt: null, explorerUrl: null, depositId: null, review: { id: "un_1" }, others: [{ refCode: "Q7wz9K2p", lastTxHash: null }] },
    });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/deposits/lookup?ref=482U1j3A62", method: "GET", data: undefined });
  });

  it("checks the code first", async () => {
    const calls = apiMock.callCount();
    await expect(findDepositByRef("482U")).resolves.toMatchObject({ ok: false, error: { fields: { ref: expect.any(String) } } });
    await expect(findDepositByRef("482U1j3A62!")).resolves.toMatchObject({ ok: false });
    await expect(findDepositByRef(undefined as never)).resolves.toMatchObject({ ok: false });
    expect(apiMock.callCount()).toBe(calls);
    apiMock.failsWith({ code: "not_found", message: "No deposit has this reference code." }, 404);
    await expect(findDepositByRef("482U1j3A62")).resolves.toMatchObject({ ok: false, error: { code: "not_found" } });
  });
});
