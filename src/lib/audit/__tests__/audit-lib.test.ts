import { csvResponse, exportFileName } from "@/lib/audit/export";
import { actingFor, actorName, auditValue, changeText, entityHref, whereFrom } from "@/lib/audit/labels";
import { AUDIT_QUERY, COMPANY_AUDIT_LIST_FILTERS, auditExportHref, auditExportSearch, auditScope, auditSearch } from "@/lib/audit/query";
import { parseListQuery } from "@/lib/tables/query";
import { makeAuditEntry } from "@/test/factories";

const base = { status: null, q: null, sort: null, cursor: null, limit: 25 };

describe("audit query", () => {
  it("keeps only the filters it knows, from the address", () => {
    const q = parseListQuery({ actorKind: "admin", area: "campaign", entityType: "nope", entityId: "prd_1", from: "2026-12-01", to: "bad" }, AUDIT_QUERY);
    expect(q.filters).toEqual({ actorKind: "admin", area: "campaign", entityId: "prd_1", from: "2026-12-01" });
  });

  it("sends the area as an action prefix and dates as whole UTC days", () => {
    const search = auditSearch({ ...base, cursor: "c2", filters: { area: "campaign", from: "2026-12-01", to: "2026-12-02", actorId: "stf_1" } });
    const params = new URLSearchParams(search);
    expect(Object.fromEntries(params)).toEqual({ actorId: "stf_1", cursor: "c2", limit: "25", action: "campaign.", from: "2026-12-01T00:00:00Z", to: "2026-12-02T23:59:59Z" });
    expect(auditSearch(base)).toBe("limit=25");
  });

  it("exports every page as CSV", () => {
    expect(auditExportSearch({ ...base, cursor: "c2", filters: { area: "kyc" } })).toBe("action=kyc.&format=csv");
    expect(auditExportHref("/audit-log", { ...base, cursor: "c2", filters: { area: "kyc" } })).toBe("/audit-log/export?area=kyc");
  });

  it("says what a list from a link is limited to", () => {
    expect(auditScope(undefined)).toBeNull();
    expect(auditScope({ entityId: "prd_1", actorId: "stf_1" })).toBe("Showing one thing, one person.");
    expect(auditScope({ onBehalfOfId: "co_1", companyId: "co_1" })).toMatch(/for one company or investor, one company/);
  });

  it("offers a company only its own people and areas", () => {
    const [who, what] = COMPANY_AUDIT_LIST_FILTERS;
    expect(who.type === "select" && who.options.map((o) => o.value)).toEqual(["admin", "company_user"]);
    expect(what.type === "select" && what.options.map((o) => o.value)).toEqual(["company", "product", "campaign", "sales", "content"]);
  });
});

describe("audit labels", () => {
  const entry = makeAuditEntry();

  it("names who did it, and for whom", () => {
    expect(actorName(entry.actor)).toBe("Arif (admin)");
    expect(actorName({ ...entry.actor, kind: "company_user", name: "Rahim" })).toBe("Rahim (company)");
    expect(actorName({ ...entry.actor, kind: "investor", name: "Amina" })).toBe("Amina (investor)");
    expect(actorName({ ...entry.actor, kind: "system" })).toBe("System");
    expect(actingFor(entry.actor)).toBe("for Dhaka Tea Co");
    expect(actingFor({ ...entry.actor, onBehalfOf: null })).toBeNull();
  });

  it("shows values and changes in a few words", () => {
    expect(auditValue(null)).toBe("—");
    expect(auditValue(undefined)).toBe("—");
    expect(auditValue("")).toBe("—");
    expect(auditValue(2.5)).toBe("2.5");
    expect(auditValue(false)).toBe("false");
    expect(auditValue({ a: 1 })).toBe('{"a":1}');
    expect(auditValue("x".repeat(100))).toHaveLength(80);
    expect(changeText(entry.changes[0])).toBe("campaign.status: live → paused");
    expect(whereFrom(entry)).toBe("203.0.113.7 · Chrome on Windows");
    expect(whereFrom({ ip: null, device: "Safari" })).toBe("Safari");
    expect(whereFrom({ ip: null, device: null })).toBeNull();
  });

  it("links each thing to its page", () => {
    const link = (type: string, companyId: string | null = "co_1") => entityHref({ entity: { type, id: "x 1", label: "X" }, companyId }, "admin");
    expect(link("product")).toBe("/products/x%201?company=co_1");
    expect(link("product", null)).toBeNull();
    expect(link("company")).toBe("/companies/x%201");
    expect(link("application")).toBe("/applications/x%201");
    expect(link("investor")).toBe("/investors/x%201");
    expect(link("investment")).toBe("/investments/x%201");
    expect(link("deposit")).toBe("/deposits/x%201");
    expect(link("withdrawal")).toBe("/withdrawals/x%201");
    expect(link("settings")).toBeNull();
    expect(entityHref(entry, "company")).toBe("/products/prd_1");
    expect(entityHref({ ...entry, entity: { ...entry.entity, type: "company" } }, "company")).toBeNull();
  });
});

describe("audit export", () => {
  it("names the file by the UTC day", () => {
    expect(exportFileName("audit-log", Date.parse("2026-12-03T23:30:00Z"))).toBe("audit-log-2026-12-03.csv");
  });

  it("answers a CSV download", async () => {
    const res = csvResponse({ ok: true, status: 200, data: "id\naud_1", durationMs: 1 }, "audit-log-2026-12-03.csv");
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toMatch(/text\/csv/);
    expect(res.headers.get("Content-Disposition")).toBe('attachment; filename="audit-log-2026-12-03.csv"');
    await expect(res.text()).resolves.toBe("id\naud_1");
  });

  it("hides a refused export as missing, and says why otherwise", async () => {
    const fail = (status: number) => csvResponse({ ok: false, status, error: { code: "x", message: "The API is down." }, durationMs: 1 }, "a.csv");
    expect(fail(403).status).toBe(404);
    expect(fail(404).status).toBe(404);
    await expect(fail(404).text()).resolves.toMatch(/could not be found/);
    expect(fail(401).status).toBe(401);
    const down = fail(503);
    expect(down.status).toBe(502);
    await expect(down.text()).resolves.toBe("The API is down.");
  });
});
