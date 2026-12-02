import { INBOX_TABS, LEVELS, WAITING, fundedPercent, inboxHref, inboxHrefFor, inboxType, productHref, toDoHref, totalWaiting, waitingText } from "@/lib/dashboard/labels";
import { makeAdminDashboard, makeCompanyDashboard, makeInboxItem } from "@/test/factories";
import type { InboxItem } from "@/types/dashboard";

describe("waiting for you", () => {
  it("counts each kind in words", () => {
    const pauses = WAITING[0];
    expect(waitingText(1, pauses)).toBe("1 paused by a company");
    expect(waitingText(2, pauses)).toBe("2 paused by companies");
    expect(waitingText(1200, WAITING[1])).toBe("1,200 company applications");
    expect(totalWaiting(makeAdminDashboard().waiting)).toBe(14);
  });
});

describe("inbox", () => {
  it("reads its tab from the address", () => {
    expect(INBOX_TABS[0]).toEqual({ value: null, label: "All" });
    expect(inboxType("kyc")).toBe("kyc");
    expect(inboxType("nope")).toBeNull();
    expect(inboxType(undefined)).toBeNull();
    expect(inboxHrefFor(null)).toBe("/inbox");
    expect(inboxHrefFor("withdrawal")).toBe("/inbox?type=withdrawal");
    expect(LEVELS.alert?.tone).toBe("danger");
    expect(LEVELS.normal).toBeNull();
  });

  it("opens a product as its company, or the list without one", () => {
    expect(productHref("prd 1", "co_1", "sales")).toBe("/products/prd%201?company=co_1&tab=sales");
    expect(productHref("prd_1", "co_1")).toBe("/products/prd_1?company=co_1");
    expect(productHref("prd_1", null)).toBe("/products");
    expect(productHref("prd_1", null, "sales", "/sales-data")).toBe("/sales-data");
  });

  it("opens each item where it is decided", () => {
    const link = (type: Partial<InboxItem>, companyId: string | null = "co_1") =>
      inboxHref(makeInboxItem({ ...type, link: { kind: "x", id: "id 1", companyId } }));
    expect(link({ type: "application" })).toBe("/applications/id%201");
    expect(link({ type: "product_review" })).toBe("/products/id%201?company=co_1");
    expect(link({ type: "product_review" }, null)).toBe("/products?status=in_review");
    expect(link({ type: "company_pause" })).toBe("/products/id%201?company=co_1&tab=campaign");
    expect(link({ type: "company_pause" }, null)).toBe("/campaigns?status=paused");
    expect(link({ type: "request" })).toBe("/campaigns");
    expect(link({ type: "kyc" })).toBe("/identity-checks/id%201");
    expect(link({ type: "withdrawal" })).toBe("/withdrawals/id%201");
    expect(link({ type: "stuck_payout" })).toBe("/investments/id%201");
  });
});

describe("campaigns and the company's to do", () => {
  it("works out how full a campaign is", () => {
    expect(fundedPercent(3200000, 5000000)).toBe(64);
    expect(fundedPercent(6000000, 5000000)).toBe(100);
    expect(fundedPercent(100, null)).toBeNull();
    expect(fundedPercent(100, 0)).toBeNull();
  });

  it("leads each to do line where it is done", () => {
    const [sales, questions] = makeCompanyDashboard().toDo;
    expect(toDoHref(sales)).toBe("/products/prd_1?tab=sales");
    expect(toDoHref({ ...sales, productId: null })).toBe("/sales-data");
    expect(toDoHref(questions)).toBe("/questions");
    expect(toDoHref({ ...questions, kind: "changes_requested", productId: "prd_2" })).toBe("/products/prd_2");
    expect(toDoHref({ ...questions, kind: "changes_requested" })).toBeNull();
    expect(toDoHref({ ...questions, kind: "request_decided" })).toBe("/requests");
    expect(toDoHref({ ...questions, kind: "other" })).toBeNull();
  });
});
