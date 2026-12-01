import { clientIp } from "@/lib/api/client-ip";

let requestHeaders = new Headers();
jest.mock("next/headers", () => ({ headers: async () => requestHeaders }));

describe("clientIp", () => {
  it("takes the first address from X-Forwarded-For", async () => {
    requestHeaders = new Headers({ "x-forwarded-for": " 203.0.113.7 , 10.0.0.1" });
    await expect(clientIp()).resolves.toBe("203.0.113.7");
  });

  it("falls back to X-Real-IP", async () => {
    requestHeaders = new Headers({ "x-real-ip": "198.51.100.2" });
    await expect(clientIp()).resolves.toBe("198.51.100.2");
  });

  it("is null when neither header is there", async () => {
    requestHeaders = new Headers();
    await expect(clientIp()).resolves.toBeNull();
  });
});
