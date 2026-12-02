import { getAdmins } from "@/lib/api/admin-data";
import { adminInvite } from "@/lib/api/schemas/admins";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeAdmin } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));
jest.mock("react", () => ({ ...jest.requireActual("react"), cache: (fn: unknown) => fn }));

const base = { status: null, q: null, sort: null, cursor: null, limit: 25 };

describe("admin reads", () => {
  useApiMock();

  it("reads admins by status, a page at a time", async () => {
    apiMock.succeedsWith({ data: [makeAdmin(), makeAdmin({ id: "stf_2", status: "invited", lastSignInAt: null })], nextCursor: null, total: 2 });
    await expect(getAdmins({ ...base, status: "invited" })).resolves.toMatchObject({ ok: true, data: { total: 2, data: [{ id: "stf_1" }, { id: "stf_2" }] } });
    expect(apiMock.lastCall().endpoint).toBe("/admin/admins?status=invited&limit=25");
  });

  it("shows the error state for an answer that doesn't match", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    apiMock.succeedsWith({ data: [{ id: "stf_1" }], nextCursor: null });
    await expect(getAdmins(base)).resolves.toMatchObject({ ok: false, status: 502 });
  });
});

describe("adminInvite", () => {
  it("reads who was invited and until when", () => {
    expect(adminInvite({ email: "n@example.com", name: "Nabila", expiresAt: "2026-12-10T09:00:00Z", invitedBy: "Arif" })).toMatchObject({ ok: true, value: { name: "Nabila" } });
    expect(adminInvite({ email: "n@example.com" }).ok).toBe(false);
  });
});
