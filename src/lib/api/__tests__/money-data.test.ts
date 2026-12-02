import { isApiConfigured } from "@/lib/api/config";
import { getDeposit, getDeposits, getInvestorDeposits, getInvestorWithdrawals, getWithdrawal, getWithdrawals } from "@/lib/api/money-data";
import { batchResults, depositAdmin, withdrawalAdmin } from "@/lib/api/schemas/money";
import { networkSetting } from "@/lib/api/schemas/settings";
import { getNetworks } from "@/lib/api/settings-data";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeDeposit, makeNetworkSetting, makeWithdrawal } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));
jest.mock("react", () => ({ ...jest.requireActual("react"), cache: (fn: unknown) => fn }));

beforeEach(() => jest.mocked(isApiConfigured).mockReturnValue(true));

const base = { status: null, q: null, sort: null, cursor: null, limit: 25 };

describe("money reads", () => {
  useApiMock();

  it("lists and reads deposits", async () => {
    apiMock.succeedsWith({ data: [makeDeposit()], nextCursor: null, total: 1 });
    await expect(getDeposits({ ...base, status: "unmatched" })).resolves.toMatchObject({ ok: true, data: { total: 1, data: [{ id: "dep_1" }] } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/deposits?limit=25&adminStatus=unmatched" });
    apiMock.succeedsWith(makeDeposit());
    await expect(getDeposit("dep 1")).resolves.toMatchObject({ ok: true, data: { reference: "DEP-10482" } });
    expect(apiMock.lastCall().endpoint).toBe("/admin/deposits/dep%201");
  });

  it("lists waiting withdrawals by default, and reads one", async () => {
    apiMock.succeedsWith({ data: [makeWithdrawal()], nextCursor: "c2", total: 3 });
    await expect(getWithdrawals(base)).resolves.toMatchObject({ ok: true, data: { nextCursor: "c2" } });
    expect(apiMock.lastCall().endpoint).toBe("/admin/withdrawals?limit=25&reviewStatus=awaiting_review");
    apiMock.succeedsWith(makeWithdrawal());
    await expect(getWithdrawal("wd_1")).resolves.toMatchObject({ ok: true, data: { quote: { receiveCents: 101841 } } });
    expect(apiMock.lastCall().endpoint).toBe("/admin/withdrawals/wd_1");
  });

  it("reads one investor's deposits and withdrawals", async () => {
    apiMock.succeedsWith({ data: [], nextCursor: null });
    await getInvestorDeposits("inv_1", 10);
    expect(apiMock.lastCall().endpoint).toBe("/admin/deposits?investorId=inv_1&limit=10");
    await getInvestorWithdrawals("inv_1", 10);
    expect(apiMock.lastCall().endpoint).toBe("/admin/withdrawals?investorId=inv_1&limit=10");
  });

  it("reads coins and networks in the investor's order", async () => {
    apiMock.succeedsWith([makeNetworkSetting({ network: "ERC20", sortOrder: 2 }), makeNetworkSetting({ sortOrder: 1 })]);
    await expect(getNetworks()).resolves.toMatchObject({ ok: true, data: [{ network: "TRC20" }, { network: "ERC20" }] });
    expect(apiMock.lastCall().endpoint).toBe("/admin/settings/networks");
    apiMock.failsWith({ code: "forbidden" }, 403);
    await expect(getNetworks()).resolves.toMatchObject({ ok: false });
  });
});

describe("money decoders", () => {
  it("reads an unmatched deposit with the provider's fields missing", () => {
    const { provider, onChainAmount, matchedBy, note, investor, ...d } = makeDeposit();
    void [provider, onChainAmount, matchedBy, note, investor];
    expect(depositAdmin({ ...d, adminStatus: "unmatched" })).toMatchObject({ ok: true, value: { investor: null, provider: null, onChainAmount: null, note: null } });
    expect(depositAdmin({ ...d, adminStatus: "lost_in_space", status: "odd" })).toMatchObject({ ok: true, value: { adminStatus: "confirming", status: "pending" } });
    expect(depositAdmin({ ...d, amountCents: "1019.90" })).toMatchObject({ ok: false, path: "$.amountCents" });
  });

  it("keeps only https explorer links", () => {
    const d = makeDeposit();
    expect(depositAdmin({ ...d, crypto: { ...d.crypto, explorerUrl: "javascript:alert(1)" } })).toMatchObject({ ok: true, value: { crypto: { explorerUrl: null } } });
    expect(depositAdmin({ ...d, crypto: { ...d.crypto, explorerUrl: null } })).toMatchObject({ ok: true, value: { crypto: { explorerUrl: null } } });
    expect(depositAdmin({ ...d, crypto: { ...d.crypto, explorerUrl: 7 } })).toMatchObject({ ok: false, path: "$.crypto.explorerUrl" });
  });

  it("requires a withdrawal's amounts, and reads unknown values safely", () => {
    const w = makeWithdrawal();
    expect(withdrawalAdmin({ ...w, quote: { ...w.quote, receiveCents: null } })).toMatchObject({ ok: false, path: "$.quote.receiveCents" });
    expect(
      withdrawalAdmin({
        ...w,
        reviewStatus: "queued",
        address: { ...w.address, addedBy: "robot", name: undefined },
        flags: [{ code: "new_rule", level: "purple", message: "Odd." }, { nope: true }],
      }),
    ).toMatchObject({ ok: true, value: { reviewStatus: "awaiting_review", address: { addedBy: "support", name: "Saved address" }, flags: [{ level: "alert" }] } });
  });

  it("reads batch results and network settings", () => {
    expect(batchResults({ results: [{ id: "wd_1", ok: true }, { id: "wd_2", ok: false, code: "alert_flag" }] })).toEqual({
      ok: true,
      value: [
        { id: "wd_1", ok: true, code: null },
        { id: "wd_2", ok: false, code: "alert_flag" },
      ],
    });
    expect(batchResults([{ id: "wd_1" }])).toMatchObject({ ok: false });
    const { sortOrder, updatedBy, updatedAt, typicalMinutes, ...s } = makeNetworkSetting();
    void [sortOrder, updatedBy, updatedAt, typicalMinutes];
    expect(networkSetting(s)).toMatchObject({ ok: true, value: { sortOrder: 0, updatedBy: null, typicalMinutes: null } });
  });
});
