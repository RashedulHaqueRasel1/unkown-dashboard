import { currentPortal } from "@/lib/auth/current-portal";

let requestHeaders = new Headers();
jest.mock("next/headers", () => ({ headers: async () => requestHeaders }));

describe("currentPortal", () => {
  it("reads the host, preferring the forwarded host behind a proxy", async () => {
    requestHeaders = new Headers({ host: "company.vestora.example" });
    await expect(currentPortal()).resolves.toBe("company");

    requestHeaders = new Headers({ host: "internal:3000", "x-forwarded-host": "adminzx.vestora.example" });
    await expect(currentPortal()).resolves.toBe("admin");
  });
});
