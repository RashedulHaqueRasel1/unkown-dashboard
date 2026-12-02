import { isApiConfigured } from "@/lib/api/config";
import { getInvestment, getInvestments, getInvestorInvestments, getStuckPayouts } from "@/lib/api/investment-data";
import { investmentAdmin, investmentDetail, payoutPreview, stuckPayout } from "@/lib/api/schemas/investments";
import { companyFunding, ledgerEntry, treasury } from "@/lib/api/schemas/treasury";
import { getCompanyFunding, getLedger, getOwnFunding, getTreasury } from "@/lib/api/treasury-data";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeFunding, makeInvestment, makeLedgerEntry, makePayoutPreview, makeTreasury } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));
jest.mock("react", () => ({ ...jest.requireActual("react"), cache: (fn: unknown) => fn }));

beforeEach(() => jest.mocked(isApiConfigured).mockReturnValue(true));

const base = { status: null, q: null, sort: null, cursor: null, limit: 25 };
const stuck = { investmentId: "inv_8f2c", product: { id: "prd_1", name: "Premium tea blend", companyName: "Dhaka Tea Co" }, investorName: "Amina Rahman", amountCents: 100000, maturesAt: "2026-11-30T15:17:00Z", reason: "data_missing", missingPeriods: ["2026-11-30T14:00:00Z"] };

describe("investment reads", () => {
  useApiMock();

  it("lists, reads and reads one investor's", async () => {
    apiMock.succeedsWith({ data: [makeInvestment()], nextCursor: null, total: 1 });
    await expect(getInvestments({ ...base, status: "calculating", filters: { plan: "high_risk" } })).resolves.toMatchObject({ ok: true, data: { total: 1, data: [{ id: "inv_8f2c" }] } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/investments?status=calculating&plan=high_risk&limit=25" });
    apiMock.succeedsWith(makeInvestment({ events: [{ type: "invested", at: "2026-11-29T15:17:00Z", actor: null }] }));
    await expect(getInvestment("inv 1")).resolves.toMatchObject({ ok: true, data: { events: [{ type: "invested" }] } });
    expect(apiMock.lastCall().endpoint).toBe("/admin/investments/inv%201");
    apiMock.succeedsWith({ data: [], nextCursor: null });
    await getInvestorInvestments("inv_u_1", 25);
    expect(apiMock.lastCall().endpoint).toBe("/admin/investments?investorId=inv_u_1&limit=25");
  });

  it("lists stuck payouts, page by page", async () => {
    apiMock.succeedsWith({ data: [stuck], nextCursor: "c2" });
    await expect(getStuckPayouts(null)).resolves.toMatchObject({ ok: true, data: { nextCursor: "c2", total: null, data: [{ reason: "data_missing" }] } });
    expect(apiMock.lastCall().endpoint).toBe("/admin/payouts/stuck");
    await getStuckPayouts("c 2");
    expect(apiMock.lastCall().endpoint).toBe("/admin/payouts/stuck?cursor=c%202");
  });
});

describe("treasury reads", () => {
  useApiMock();

  it("reads the treasury, the ledger and funding", async () => {
    apiMock.succeedsWith(makeTreasury());
    await expect(getTreasury()).resolves.toMatchObject({ ok: true, data: { balances: { reserveFundCents: 25000000 } } });
    expect(apiMock.lastCall().endpoint).toBe("/admin/treasury");
    apiMock.succeedsWith({ data: [makeLedgerEntry()], nextCursor: null, total: 1 });
    await getLedger({ ...base, filters: { account: "reserve_fund", from: "2026-11-01" } });
    expect(apiMock.lastCall().endpoint).toBe("/admin/treasury/ledger?account=reserve_fund&limit=25&from=2026-11-01T00%3A00%3A00Z");
    apiMock.succeedsWith(makeFunding());
    await expect(getCompanyFunding("co 1")).resolves.toMatchObject({ ok: true, data: { outstandingCents: 18600 } });
    expect(apiMock.lastCall().endpoint).toBe("/admin/companies/co%201/funding");
    await getOwnFunding();
    expect(apiMock.lastCall().endpoint).toBe("/company/funding");
  });
});

describe("investment decoders", () => {
  it("fills what the investor object may leave out", () => {
    const { companyId, autoRenew, cancellableUntil, currentUnitValue, currentValueCents, result, renewedFromId, renewedToId, transactionFeePercent, createdBy, calculation, stuck: s, events, ...bare } = makeInvestment();
    void [companyId, autoRenew, cancellableUntil, currentUnitValue, currentValueCents, result, renewedFromId, renewedToId, transactionFeePercent, createdBy, calculation, s, events];
    expect(investmentDetail({ ...bare, status: "teleported" })).toMatchObject({
      ok: true,
      value: { status: "calculating", companyId: null, autoRenew: false, calculation: null, stuck: null, events: [], transactionFeePercent: null },
    });
    expect(investmentAdmin({ ...bare, plan: "medium_risk" })).toMatchObject({ ok: false });
  });

  it("reads a calculation, its settlements and why it's stuck", () => {
    const res = investmentAdmin({
      ...makeInvestment(),
      calculation: {
        startUnitValue: 120,
        endUnitValue: 122.4,
        grossCents: 102000,
        profitCents: 2000,
        transactionFeeCents: 50,
        payoutCents: 101950,
        periodsUsed: { from: "2026-11-29T15:00:00Z", to: "2026-11-30T15:00:00Z", count: 24 },
        settlements: [{ at: "2026-12-03T10:00:00Z", oldPayoutCents: 101950, newPayoutCents: 101500, differenceCents: -450 }, { broken: true }],
      },
      stuck: { since: "2026-11-30T17:17:00Z", reason: "gremlins", missingPeriods: ["2026-11-30T14:00:00Z", "not a date"] },
    });
    expect(res).toMatchObject({
      ok: true,
      value: {
        calculation: { lowRiskFloorApplied: false, formulaType: null, settlements: [{ cause: "correction", takenCents: 0, notRecoveredCents: 0, by: null }] },
        stuck: { reason: "error", missingPeriods: ["2026-11-30T14:00:00Z"] },
      },
    });
    expect(stuckPayout({ ...stuck, product: { id: "p", name: "n" }, missingPeriods: undefined })).toMatchObject({ ok: true, value: { product: { companyName: "" }, missingPeriods: [] } });
  });

  it("reads a payout preview bare or wrapped, never with a missing figure", () => {
    expect(payoutPreview(makePayoutPreview())).toMatchObject({ ok: true, value: { payoutCents: 101950 } });
    expect(payoutPreview({ calculation: makePayoutPreview({ periodsUsed: undefined } as never) })).toMatchObject({ ok: true, value: { periodsUsed: null } });
    expect(payoutPreview({ ...makePayoutPreview(), payoutCents: null })).toMatchObject({ ok: false });
    expect(payoutPreview(null)).toMatchObject({ ok: false });
  });
});

describe("treasury decoders", () => {
  it("never reads a missing check as balanced", () => {
    const { checks, products, companiesBehind, reserveLow, ...bare } = makeTreasury();
    void [checks, products, companiesBehind, reserveLow];
    expect(treasury(bare)).toMatchObject({ ok: true, value: { checks: null, products: [], companiesBehind: [], reserveLow: false } });
    expect(treasury({ ...bare, balances: { ...bare.balances, reserveFundCents: "lots" } })).toMatchObject({ ok: false });
  });

  it("reads ledger entries and funding with optional fields missing", () => {
    expect(ledgerEntry({ id: "l", at: "2026-12-01T00:00:00Z", type: "deposit", from: "outside", to: "investor_available", amountCents: 1 })).toMatchObject({
      ok: true,
      value: { investorId: null, by: null, reversesId: null, reference: null },
    });
    const { byProduct, entries, ...bare } = makeFunding();
    void [byProduct, entries];
    expect(companyFunding(bare)).toMatchObject({ ok: true, value: { byProduct: [], entries: [], currency: "USD" } });
  });
});
