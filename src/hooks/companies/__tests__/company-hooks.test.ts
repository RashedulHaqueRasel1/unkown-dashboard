/** @jest-environment jsdom */
import { approveApplication, markApplicationDuplicate, rejectApplication, requestApplicationInfo } from "@/actions/applications/decisions";
import { createCompany, setCompanyOwner, setCompanySuspended, startActingAs, stopActingAs, updateCompanyAdmin } from "@/actions/companies/manage";
import { useApplicationDecisions } from "@/hooks/applications/useApplicationDecisions";
import { useCompanyAdmin, useCreateCompany } from "@/hooks/companies/useCompanyAdmin";
import { useStopActing } from "@/hooks/shell/useActing";
import { useListSearch } from "@/hooks/tables/useListSearch";
import { makeApiError, makeApplication, makeCompanyAdmin } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/applications/decisions", () => ({
  approveApplication: jest.fn(async () => ({ ok: true, data: null })),
  requestApplicationInfo: jest.fn(async () => ({ ok: true, data: null })),
  rejectApplication: jest.fn(async () => ({ ok: true, data: null })),
  markApplicationDuplicate: jest.fn(async () => ({ ok: true, data: null })),
}));
jest.mock("@/actions/companies/manage", () => ({
  createCompany: jest.fn(),
  setCompanyOwner: jest.fn(async () => ({ ok: true, data: null })),
  setCompanySuspended: jest.fn(async () => ({ ok: true, data: null })),
  updateCompanyAdmin: jest.fn(async () => ({ ok: true, data: null })),
  startActingAs: jest.fn(),
  stopActingAs: jest.fn(),
}));

const router = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

beforeEach(() => {
  router.push.mockReset();
  router.replace.mockReset();
});

describe("useApplicationDecisions", () => {
  it("sends each decision for this application with its dialog's values", async () => {
    const { result } = renderHook(() => useApplicationDecisions(makeApplication(), "app_3"));
    expect(result.current.approve.values).toEqual({ ownerEmail: "nadia@sunharvest.example", ownerName: "Nadia Karim", reason: "" });

    await act(() => result.current.approve.submit());
    expect(approveApplication).toHaveBeenCalledWith("app_12", { ownerEmail: "nadia@sunharvest.example", ownerName: "Nadia Karim", reason: "" });

    act(() => result.current.askInfo.setValue("message", "Send your certificate."));
    await act(() => result.current.askInfo.submit());
    expect(requestApplicationInfo).toHaveBeenCalledWith("app_12", "Send your certificate.");

    act(() => result.current.reject.setValue("reason", "Too early."));
    await act(() => result.current.reject.submit());
    expect(rejectApplication).toHaveBeenCalledWith("app_12", "Too early.");

    await act(() => result.current.duplicate.submit());
    expect(markApplicationDuplicate).toHaveBeenCalledWith("app_12", "app_3");
  });

  it("starts with no duplicate chosen when there are none", () => {
    const { result } = renderHook(() => useApplicationDecisions(makeApplication(), null));
    expect(result.current.duplicate.values).toEqual({ duplicateOfId: "" });
  });
});

describe("useCompanyAdmin", () => {
  it("suspends an active company and reactivates a suspended one", async () => {
    const { result } = renderHook(() => useCompanyAdmin(makeCompanyAdmin()));
    act(() => result.current.suspend.setValue("reason", "Unpaid."));
    await act(() => result.current.suspend.submit());
    expect(setCompanySuspended).toHaveBeenLastCalledWith("co_1", true, "Unpaid.");

    const suspended = renderHook(() => useCompanyAdmin(makeCompanyAdmin({ status: "suspended" })));
    await act(() => suspended.result.current.suspend.submit());
    expect(setCompanySuspended).toHaveBeenLastCalledWith("co_1", false, "");
  });

  it("sends only the admin details that changed", async () => {
    const { result } = renderHook(() => useCompanyAdmin(makeCompanyAdmin()));
    act(() => result.current.details.setValue("reason", "Checked."));
    await act(() => result.current.details.submit());
    expect(updateCompanyAdmin).toHaveBeenLastCalledWith("co_1", { reason: "Checked." });

    act(() => {
      result.current.details.setValue("verified", false);
      result.current.details.setValue("slug", "dhaka-tea");
      result.current.details.setValue("registrationNumber", "C-2");
    });
    act(() => result.current.toggleCheck("registration"));
    act(() => result.current.toggleCheck("site_visit"));
    await act(() => result.current.details.submit());
    expect(updateCompanyAdmin).toHaveBeenLastCalledWith("co_1", { reason: "Checked.", verified: false, slug: "dhaka-tea", registrationNumber: "C-2", trustChecks: ["tax", "site_visit"] });

    const noNumber = renderHook(() => useCompanyAdmin(makeCompanyAdmin({ registrationNumber: null })));
    expect(noNumber.result.current.details.values.registrationNumber).toBe("");
  });

  it("sets a new owner", async () => {
    const { result } = renderHook(() => useCompanyAdmin(makeCompanyAdmin()));
    act(() => result.current.owner.setValue("email", "karim@dhakatea.example"));
    await act(() => result.current.owner.submit());
    expect(setCompanyOwner).toHaveBeenCalledWith("co_1", { email: "karim@dhakatea.example", name: "", reason: "" });
  });

  it("acts as the company and opens its dashboard, or shows why not", async () => {
    const { result } = renderHook(() => useCompanyAdmin(makeCompanyAdmin()));
    jest.mocked(startActingAs).mockResolvedValueOnce({ ok: true, data: { id: "co_1", name: "Dhaka Tea Co" } });
    await act(() => result.current.actAs());
    expect(router.push).toHaveBeenCalledWith("/");

    jest.mocked(startActingAs).mockResolvedValueOnce({ ok: false, error: makeApiError({ message: "Gone." }) });
    await act(() => result.current.actAs());
    expect(result.current.actAsError).toBe("Gone.");
  });
});

describe("useCreateCompany", () => {
  it("fills the shared fields, toggles countries, and opens the new company", async () => {
    jest.mocked(createCompany).mockResolvedValue({ ok: true, data: { company: makeCompanyAdmin({ id: "co 9" }), invite: { email: "a@b.co", expiresAt: "2026-12-08T10:00:00Z" } } });
    const { result } = renderHook(() => useCreateCompany());
    act(() => {
      result.current.setProfile("name")("SunHarvest");
      result.current.set("ownerName")("Nadia");
    });
    act(() => result.current.editors.toggleCountry("BD"));
    act(() => result.current.editors.toggleCountry("GB"));
    act(() => result.current.editors.toggleCountry("BD"));
    act(() => result.current.toggleCheck("tax"));
    act(() => result.current.toggleCheck("address"));
    act(() => result.current.toggleCheck("tax"));
    act(() => result.current.editors.addLeader());
    act(() => result.current.editors.setLeader(0, "name", "Nadia Rahman"));
    act(() => result.current.editors.setSocial("linkedin", "https://linkedin.com/company/sun"));
    expect(result.current.values).toMatchObject({
      name: "SunHarvest",
      ownerName: "Nadia",
      countries: ["GB"],
      trustChecks: ["address"],
      leaders: [{ name: "Nadia Rahman", role: "", linkedinUrl: "" }],
      socialLinks: { linkedin: "https://linkedin.com/company/sun" },
    });
    expect(result.current.strength.score).toBeGreaterThan(0);
    act(() => result.current.editors.removeLeader(0));
    expect(result.current.values.leaders).toEqual([]);

    await act(() => result.current.submit());
    expect(router.push).toHaveBeenCalledWith("/companies/co%209");
  });
});

describe("useStopActing", () => {
  it("goes back to the company's page, or the list", async () => {
    jest.mocked(stopActingAs).mockResolvedValueOnce({ ok: true, data: { id: "co_1", name: "Dhaka Tea Co" } });
    const { result } = renderHook(() => useStopActing());
    await act(() => result.current.stop());
    expect(router.push).toHaveBeenLastCalledWith("/companies/co_1");

    jest.mocked(stopActingAs).mockResolvedValueOnce({ ok: true, data: null });
    await act(() => result.current.stop());
    expect(router.push).toHaveBeenLastCalledWith("/companies");
  });
});

describe("useListSearch", () => {
  const query = { status: "received", q: "sun", sort: null, cursor: "c2", limit: 25 };

  it("puts the search and sort in the address, from the first page", () => {
    const { result } = renderHook(() => useListSearch("/applications", query));
    expect(result.current.q).toBe("sun");
    act(() => result.current.setQ(" harvest "));
    act(() => result.current.submit({ preventDefault: jest.fn() } as never));
    expect(router.replace).toHaveBeenLastCalledWith("/applications?status=received&q=harvest", { scroll: false });

    act(() => result.current.clear());
    expect(result.current.q).toBe("");
    expect(router.replace).toHaveBeenLastCalledWith("/applications?status=received", { scroll: false });

    act(() => result.current.sortBy("-receivedAt"));
    expect(router.replace).toHaveBeenLastCalledWith("/applications?status=received&q=sun&sort=-receivedAt", { scroll: false });
    act(() => result.current.sortBy(""));
    expect(router.replace).toHaveBeenLastCalledWith("/applications?status=received&q=sun", { scroll: false });
  });

  it("puts a screen filter in the address, and takes it out again", () => {
    const { result } = renderHook(() => useListSearch("/deposits", { ...query, filters: { asset: "USDT" } }));
    act(() => result.current.filterBy("network", "TRC20"));
    expect(router.replace).toHaveBeenLastCalledWith("/deposits?status=received&q=sun&asset=USDT&network=TRC20", { scroll: false });
    act(() => result.current.filterBy("asset", ""));
    expect(router.replace).toHaveBeenLastCalledWith("/deposits?status=received&q=sun", { scroll: false });
  });

  it("starts empty without a search", () => {
    const { result } = renderHook(() => useListSearch("/companies", { ...query, q: null }));
    expect(result.current.q).toBe("");
    act(() => result.current.submit());
    expect(router.replace).toHaveBeenLastCalledWith("/companies?status=received", { scroll: false });
  });
});
