import { isApiConfigured } from "@/lib/api/config";
import { exportAuditLog, getAuditLog, getCompanyAuditLog } from "@/lib/api/audit-data";
import { getAdminDashboard, getCompanyDashboard, getInbox } from "@/lib/api/dashboard-data";
import { getMessages } from "@/lib/api/message-data";
import { adminDashboard, companyDashboard, inbox } from "@/lib/api/schemas/dashboard";
import { sentMessage } from "@/lib/api/schemas/messages";
import { feeSettings } from "@/lib/api/schemas/settings";
import { getFees, getRules } from "@/lib/api/settings-data";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeAdminDashboard, makeAuditEntry, makeCompanyDashboard, makeFees, makeInbox, makeInboxItem, makeRules, makeSentMessage } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));
jest.mock("react", () => ({ ...jest.requireActual("react"), cache: (fn: unknown) => fn }));

beforeEach(() => jest.mocked(isApiConfigured).mockReturnValue(true));

const base = { status: null, q: null, sort: null, cursor: null, limit: 25 };

describe("settings reads", () => {
  useApiMock();

  it("reads the fees and the rules", async () => {
    apiMock.succeedsWith(makeFees());
    await expect(getFees()).resolves.toMatchObject({ ok: true, data: { current: { transactionFeePercent: 2.5 }, scheduled: null } });
    expect(apiMock.lastCall().endpoint).toBe("/admin/settings/fees");
    apiMock.succeedsWith(makeRules());
    await expect(getRules()).resolves.toMatchObject({ ok: true, data: { cancelWindowMinutes: 15 } });
    expect(apiMock.lastCall().endpoint).toBe("/admin/settings/rules");
  });

  it("needs the rates, but lives without the history", () => {
    const { history, ...rest } = makeFees();
    expect(feeSettings({ current: rest.current })).toMatchObject({ ok: true, value: { scheduled: null, history: [] } });
    expect(feeSettings({ ...rest, history: [{ bad: true }, history[0]] })).toMatchObject({ ok: true, value: { history: [{ reason: "Launch." }] } });
    expect(feeSettings({ ...rest, current: { transactionFeePercent: 2.5 } }).ok).toBe(false);
    // Launch rates, never changed: no start date.
    expect(feeSettings({ ...rest, current: { ...rest.current, effectiveFrom: null } })).toMatchObject({ ok: true, value: { current: { effectiveFrom: null } } });
  });
});

describe("message reads", () => {
  useApiMock();

  it("lists sent messages, page by page", async () => {
    apiMock.succeedsWith({ data: [makeSentMessage()], nextCursor: "c2" });
    await expect(getMessages(null)).resolves.toMatchObject({ ok: true, data: { nextCursor: "c2", data: [{ recipientCount: 214 }] } });
    expect(apiMock.lastCall().endpoint).toBe("/admin/messages?limit=25");
    await getMessages("c 2");
    expect(apiMock.lastCall().endpoint).toBe("/admin/messages?limit=25&cursor=c+2");
  });

  it("reads an unknown audience or link without guessing everyone", () => {
    const m = { ...makeSentMessage(), audience: { type: "vip" }, link: { kind: "statement" }, sentBy: undefined };
    expect(sentMessage(m)).toMatchObject({ ok: true, value: { audience: { type: "investors", productId: null, investorIds: [] }, link: { kind: "none", id: null }, sentBy: null } });
  });
});

describe("dashboard reads", () => {
  useApiMock();

  it("reads the admin dashboard, the inbox and the company dashboard", async () => {
    apiMock.succeedsWith(makeAdminDashboard());
    await expect(getAdminDashboard()).resolves.toMatchObject({ ok: true, data: { investorCount: 3214 } });
    expect(apiMock.lastCall().endpoint).toBe("/admin/dashboard");
    apiMock.succeedsWith(makeInbox());
    await expect(getInbox(null, null)).resolves.toMatchObject({ ok: true, data: { counts: { all: 12 } } });
    expect(apiMock.lastCall().endpoint).toBe("/admin/inbox");
    await getInbox("kyc", "c2");
    expect(apiMock.lastCall().endpoint).toBe("/admin/inbox?type=kyc&cursor=c2");
    apiMock.succeedsWith(makeCompanyDashboard());
    await expect(getCompanyDashboard()).resolves.toMatchObject({ ok: true, data: { raisedCents: 3200000 } });
    expect(apiMock.lastCall().endpoint).toBe("/company/dashboard");
  });

  it("needs the figures and counts, and fills in what the screen can live without", () => {
    const d = makeAdminDashboard();
    const sparse = { ...d, attention: { dataLate: [{ productId: "prd_1", name: "Tea", lateSince: "2026-12-01T13:00:00Z" }, { bad: 1 }] }, liveCampaigns: undefined };
    expect(adminDashboard(sparse)).toMatchObject({
      ok: true,
      value: {
        attention: { dataLate: [{ companyId: null }], unansweredOver48h: 0, oldestWaiting: null, reserveLow: false, companiesBehind: 0, ledgerBalanced: null },
        liveCampaigns: [],
      },
    });
    expect(adminDashboard({ ...d, waiting: { ...d.waiting, kyc: undefined } }).ok).toBe(false);
    expect(adminDashboard({ ...d, investedNowCents: undefined }).ok).toBe(false);
  });

  it("drops inbox items of unknown types, and reads a missing count as none", () => {
    const res = inbox({ counts: { all: 2 }, data: [makeInboxItem({ type: "refund" as never }), { ...makeInboxItem({ type: "kyc" }), level: "urgent", subtitle: undefined, link: { kind: "investor", id: "inv_1" } }] });
    expect(res).toMatchObject({
      ok: true,
      value: { counts: { all: 2, kyc: 0 }, data: [{ type: "kyc", level: "normal", subtitle: null, link: { companyId: null } }], nextCursor: null },
    });
    expect(inbox({ counts: {}, data: [] }).ok).toBe(false);
  });

  it("reads an unknown to do as text only", () => {
    const d = makeCompanyDashboard({ toDo: [{ kind: "pay_now" as never, text: "Pay now" } as never] });
    expect(companyDashboard({ ...d, products: [{ id: "prd_2", name: "Green tea", reviewStatus: "draft" }] })).toMatchObject({
      ok: true,
      value: { toDo: [{ kind: "other", text: "Pay now", productId: null, dueAt: null }], products: [{ campaignStatus: null, poolCents: 0, targetCapCents: null, endsAt: null }] },
    });
    expect(companyDashboard({ ...d, raisedCents: "lots" }).ok).toBe(false);
  });
});

describe("audit reads and export", () => {
  useApiMock();

  it("reads the admin's and the company's log with the same filters", async () => {
    apiMock.succeedsWith({ data: [makeAuditEntry()], nextCursor: null, total: 1 });
    await expect(getAuditLog({ ...base, filters: { area: "campaign" } })).resolves.toMatchObject({ ok: true, data: { total: 1, data: [{ action: "campaign.pause" }] } });
    expect(apiMock.lastCall().endpoint).toBe("/admin/audit-log?limit=25&action=campaign.");
    await getCompanyAuditLog(base);
    expect(apiMock.lastCall().endpoint).toBe("/company/audit-log?limit=25");
  });

  it("exports as text", async () => {
    apiMock.succeedsWith("id,at\naud_1,2026-12-01");
    await expect(exportAuditLog("admin", { ...base, cursor: "c2", filters: { actorKind: "admin" } })).resolves.toMatchObject({ ok: true, data: "id,at\naud_1,2026-12-01" });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/audit-log?actorKind=admin&format=csv", responseType: "text" });
    apiMock.succeedsWith(undefined);
    await expect(exportAuditLog("company", base)).resolves.toMatchObject({ ok: true, data: "" });
    expect(apiMock.lastCall().endpoint).toBe("/company/audit-log?format=csv");
  });

  it("answers 'not connected' without an API", async () => {
    jest.mocked(isApiConfigured).mockReturnValue(false);
    const calls = apiMock.callCount();
    await expect(exportAuditLog("admin", base)).resolves.toMatchObject({ ok: false, status: 503 });
    expect(apiMock.callCount()).toBe(calls);
  });
});
