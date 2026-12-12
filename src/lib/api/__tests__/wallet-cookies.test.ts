import { WALLET_COOKIE } from "@/lib/api/config";
import { clearSession, clearWalletToken, readWalletToken, saveWalletToken } from "@/lib/api/cookies";
import { createCookieStore } from "@/test/next-mocks";

const store = createCookieStore();
jest.mock("next/headers", () => ({ cookies: async () => store }));

beforeEach(() => store.reset());

describe("wallet unlock cookie", () => {
  it("keeps the unlock for its 10 minutes, and clears it on lock and on sign-out", async () => {
    const now = jest.spyOn(Date, "now").mockReturnValue(Date.parse("2026-12-10T10:00:00Z"));
    await saveWalletToken("wlt_1", "2026-12-10T10:10:00Z");
    expect(store.__setCalls[0]).toMatchObject({ name: WALLET_COOKIE, value: "wlt_1", options: { maxAge: 600, httpOnly: true, sameSite: "strict" } });
    expect(await readWalletToken()).toBe("wlt_1");
    await clearWalletToken();
    expect(await readWalletToken()).toBeUndefined();

    await saveWalletToken("wlt_2", "2026-12-10T10:10:00Z");
    await clearSession();
    expect(await readWalletToken()).toBeUndefined();
    now.mockRestore();
  });
});
