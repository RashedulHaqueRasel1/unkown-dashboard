import { amountTypedError, approvedMessage, batchSummary, emptyMatch, holdNoteError, investorReasonError, isTxHash, matchErrors, toMatch, cleanRefCode, formatRefCode } from "@/lib/money/form";
import { canApproveInBatch, coinOn, depositStatus, flagTone, networkName, reviewStatus, shorten, withdrawalWaitTone } from "@/lib/money/labels";
import { DEPOSIT_QUERY, WITHDRAWAL_QUERY, investorMoneySearch, moneySearch } from "@/lib/money/query";
import { closesPair, limitsText, networkErrors, networkInput, openText, toNetworkChanges } from "@/lib/settings/networks";
import { parseListQuery } from "@/lib/tables/query";
import { makeNetworkSetting, makeWithdrawal } from "@/test/factories";

const HASH = "ab".repeat(32);
const base = { status: null, q: null, sort: null, cursor: null, limit: 25 };

describe("money labels", () => {
  it("names coins, networks and statuses, keeping unknown ones readable", () => {
    expect(networkName("TRC20")).toBe("Tron (TRC-20)");
    expect(networkName("SOL")).toBe("SOL");
    expect(coinOn("USDC", "BEP20")).toBe("USDC on BNB Smart Chain (BEP-20)");
    expect(depositStatus("below_minimum").label).toBe("Below minimum, not credited");
    expect(depositStatus("x" as never).value).toBe("confirming");
    expect(reviewStatus("on_hold").label).toBe("On hold");
    expect(reviewStatus("x" as never).value).toBe("awaiting_review");
  });

  it("turns amber after an hour and red after six", () => {
    const at = Date.parse("2026-12-02T10:00:00Z");
    expect(withdrawalWaitTone("2026-12-02T10:00:00Z", at + 30 * 60_000)).toBe("neutral");
    expect(withdrawalWaitTone("2026-12-02T10:00:00Z", at + 2 * 3_600_000)).toBe("caution");
    expect(withdrawalWaitTone("2026-12-02T10:00:00Z", at + 7 * 3_600_000)).toBe("danger");
  });

  it("lets only waiting withdrawals without warnings go in a batch", () => {
    expect(canApproveInBatch(makeWithdrawal())).toBe(true);
    expect(canApproveInBatch(makeWithdrawal({ flags: [{ code: "large_amount", level: "warning", message: "Big." }] }))).toBe(false);
    expect(canApproveInBatch(makeWithdrawal({ reviewStatus: "on_hold" }))).toBe(false);
    expect(flagTone({ code: "x", level: "alert", message: "" })).toBe("danger");
    expect(flagTone({ code: "x", level: "warning", message: "" })).toBe("caution");
  });

  it("shortens long hashes only", () => {
    expect(shorten(HASH)).toBe("ababab…ababab");
    expect(shorten("TXYZ")).toBe("TXYZ");
  });
});

describe("money queries", () => {
  it("reads the address filters, keeping only allowed ones", () => {
    const q = parseListQuery({ status: "stuck", asset: "USDT", network: "SOL", from: "2026-11-01", to: "2026-02-30" }, DEPOSIT_QUERY);
    expect(q).toMatchObject({ status: "stuck", filters: { asset: "USDT" } });
    expect(parseListQuery({ status: "awaiting_review" }, WITHDRAWAL_QUERY).status).toBeNull();
    expect(parseListQuery({ status: "all" }, WITHDRAWAL_QUERY).status).toBe("all");
  });

  it("sends staff statuses, stuck and whole UTC days", () => {
    expect(moneySearch({ ...base, status: "stuck", filters: { asset: "USDT", from: "2026-11-01", to: "2026-11-30" } }, "adminStatus")).toBe(
      "asset=USDT&limit=25&stuck=true&from=2026-11-01T00%3A00%3A00Z&to=2026-11-30T23%3A59%3A59Z",
    );
    expect(moneySearch({ ...base, status: "credited", q: "0xab" }, "adminStatus")).toBe("q=0xab&limit=25&adminStatus=credited");
    expect(moneySearch(base, "adminStatus")).toBe("limit=25");
  });

  it("shows waiting withdrawals by default, and every one on All", () => {
    expect(moneySearch(base, "reviewStatus")).toBe("limit=25&reviewStatus=awaiting_review");
    expect(moneySearch({ ...base, status: "all" }, "reviewStatus")).toBe("limit=25");
    expect(moneySearch({ ...base, status: "on_hold" }, "reviewStatus")).toBe("limit=25&reviewStatus=on_hold");
    expect(investorMoneySearch("inv 1", 10)).toBe("investorId=inv+1&limit=10");
  });
});

describe("money forms", () => {
  it("checks a match by hand", () => {
    expect(isTxHash(`0x${HASH}`)).toBe(true);
    expect(isTxHash(HASH)).toBe(true);
    expect(isTxHash("0x123")).toBe(false);
    expect(matchErrors(emptyMatch())).toEqual({ txHash: expect.any(String), asset: expect.any(String), network: expect.any(String), investorId: expect.any(String) });
    const good = emptyMatch({ txHash: ` 0x${HASH} `, asset: "USDT", network: "ERC20", investorId: " inv_1 ", reason: " Sent by email. " });
    expect(matchErrors(good)).toEqual({});
    expect(toMatch(good)).toEqual({ txHash: `0x${HASH}`, asset: "USDT", network: "ERC20", investorId: "inv_1", reason: "Sent by email." });
  });

  it("asks for reasons and notes of the right length", () => {
    expect(investorReasonError(" ")).toMatch(/investor reads/);
    expect(investorReasonError("x".repeat(501))).toMatch(/500/);
    expect(investorReasonError("We couldn't confirm the address.")).toBeNull();
    expect(holdNoteError("")).toMatch(/waiting for/);
    expect(holdNoteError("x".repeat(501))).toMatch(/500/);
    expect(holdNoteError("Calling the investor.")).toBeNull();
  });

  it("wants the amount typed again exactly", () => {
    expect(amountTypedError("1,019.90", 101990)).toBeNull();
    expect(amountTypedError("$1019.90", 101990)).toBeNull();
    expect(amountTypedError("1019", 101990)).toBe("Type $1,019.90 to confirm.");
  });

  it("sums up a batch approval", () => {
    expect(batchSummary([{ id: "wd_1", ok: true, code: null }])).toBe("Approved 1 withdrawal.");
    expect(batchSummary([{ id: "wd_1", ok: true, code: "not_sent_over_limit" }, { id: "wd_2", ok: true, code: "not_sent_odd" }])).toBe(
      "Approved 2 withdrawals. Not sent by itself, send from the Wallet page: wd_1 (over the auto-send limit), wd_2 (the server couldn't send it).",
    );
    expect(approvedMessage(4900, null)).toBe("Approved. Send $49.00 from the Wallet page.");
    expect(approvedMessage(4900, { sent: true, txHash: "abc" })).toMatch(/Approved and sent: \$49.00 .*abc/);
    expect(approvedMessage(4900, { sent: false, message: "No payout key." })).toBe("Approved, but not sent: No payout key. Send it from the Wallet page.");
    expect(
      batchSummary([
        { id: "wd_1", ok: true, code: null },
        { id: "wd_3", ok: true, code: null },
        { id: "wd_2", ok: false, code: "alert_flag" },
        { id: "wd_4", ok: false, code: null },
      ]),
    ).toBe("Approved 2 withdrawals. Not approved: wd_2 (it has a red warning, so approve it on its own), wd_4 (it couldn't be approved; open it to see why).");
    expect(batchSummary([{ id: "wd_2", ok: false, code: "investor_frozen" }])).toMatch(/^Nothing was approved\. .*on hold/);
  });
});

describe("network settings", () => {
  const current = makeNetworkSetting();

  it("starts from the current values and sends only changes", () => {
    const input = networkInput(current);
    expect(input).toEqual({ depositsOpen: true, withdrawalsOpen: true, minDeposit: "20.00", minWithdrawal: "20.00", networkFee: "1.00", typicalMinutes: "3", reason: "" });
    expect(networkInput(makeNetworkSetting({ typicalMinutes: null })).typicalMinutes).toBe("");
    expect(toNetworkChanges(input, current)).toEqual({});
    expect(toNetworkChanges({ ...input, withdrawalsOpen: false, depositsOpen: false, minDeposit: "25", minWithdrawal: "30", networkFee: "0", typicalMinutes: "" }, current)).toEqual({
      depositsOpen: false,
      withdrawalsOpen: false,
      minDepositCents: 2500,
      minWithdrawalCents: 3000,
      networkFeeCents: 0,
      typicalMinutes: null,
    });
    expect(toNetworkChanges({ ...input, minDeposit: "abc", typicalMinutes: "1.5" }, current)).toEqual({});
  });

  it("checks amounts and minutes", () => {
    expect(networkErrors(networkInput(current))).toEqual({});
    expect(networkErrors({ ...networkInput(current), minDeposit: "0", minWithdrawal: "x", networkFee: "-1", typicalMinutes: "2000" })).toEqual({
      minDepositCents: expect.any(String),
      minWithdrawalCents: expect.any(String),
      networkFeeCents: expect.any(String),
      typicalMinutes: expect.any(String),
    });
  });

  it("says when a change pauses a pair, and describes a pair", () => {
    expect(closesPair({ depositsOpen: false })).toBe(true);
    expect(closesPair({ withdrawalsOpen: true, minDepositCents: 100 })).toBe(false);
    expect(openText(current)).toBe("Open");
    expect(openText({ depositsOpen: false, withdrawalsOpen: false })).toBe("Paused");
    expect(openText({ depositsOpen: true, withdrawalsOpen: false })).toBe("Withdrawals paused");
    expect(openText({ depositsOpen: false, withdrawalsOpen: true })).toBe("Deposits paused");
    expect(limitsText(current)).toBe("Min $20.00 in, $20.00 out · network fee $1.00");
  });
});

describe("reference codes", () => {
  it("cleans what the admin types and groups it like the investor sees it", () => {
    expect(cleanRefCode(" 482U 1j3A-62 ")).toBe("482U1j3A62");
    expect(cleanRefCode("482U")).toBeNull();
    expect(cleanRefCode("482U1j3A62xyz")).toBeNull();
    expect(formatRefCode("482U1j3A62")).toBe("482U 1j3A 62");
  });
});
