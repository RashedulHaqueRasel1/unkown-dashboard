import { ACCESS_COOKIE, ACT_AS_COOKIE, REFRESH_COOKIE, STEP_UP_COOKIE } from "@/lib/api/config";
import { clearActingAs, clearSession, readActingAs, readRefreshToken, readSession, readStepUpToken, saveActingAs, saveSession, saveStepUpToken } from "@/lib/api/cookies";
import { makeSession } from "@/test/factories";
import { createCookieStore } from "@/test/next-mocks";

const store = createCookieStore();
jest.mock("next/headers", () => ({ cookies: async () => store }));

beforeEach(() => store.reset());

describe("session cookies", () => {
  it("saves, reads and clears a session", async () => {
    await saveSession(makeSession());
    expect(await readSession()).toBe("acc");
    expect(await readRefreshToken()).toBe("ref");
    expect(store.__setCalls.map((c) => c.name)).toEqual([ACCESS_COOKIE, REFRESH_COOKIE]);

    await clearSession();
    expect(await readSession()).toBeNull();
    expect(await readRefreshToken()).toBeNull();
  });

  it("keeps the step-up token until it expires, and clears it on sign-out", async () => {
    const now = jest.spyOn(Date, "now").mockReturnValue(Date.parse("2026-12-01T15:17:00Z"));
    await saveStepUpToken("stp_1", "2026-12-01T15:22:00Z");
    expect(store.__setCalls[0]).toMatchObject({ name: STEP_UP_COOKIE, value: "stp_1", options: { maxAge: 300, httpOnly: true, sameSite: "strict" } });
    expect(await readStepUpToken()).toBe("stp_1");

    await clearSession();
    expect(await readStepUpToken()).toBeUndefined();
    now.mockRestore();
  });

  it("keeps the acting-as company for 30 idle minutes, and clears it", async () => {
    await saveActingAs({ id: "co_1", name: "Dhaka Tea Co" });
    expect(store.__setCalls[0]).toMatchObject({ name: ACT_AS_COOKIE, options: { maxAge: 1800, httpOnly: true } });
    expect(await readActingAs()).toEqual({ id: "co_1", name: "Dhaka Tea Co" });
    await clearActingAs();
    expect(await readActingAs()).toBeNull();
  });
});
