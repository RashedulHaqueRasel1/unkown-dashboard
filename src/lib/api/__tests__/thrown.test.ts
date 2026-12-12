/** @jest-environment jsdom */
import { RELOAD_GAP_MS, isStalePage, reloadOnce, thrownError } from "@/lib/api/thrown";

describe("thrown actions and refreshes", () => {
  beforeEach(() => window.sessionStorage.clear());

  it("knows a page that is out of date with the server", () => {
    expect(isStalePage(new TypeError("Cannot read properties of null (reading 'enqueueModel')"))).toBe(true);
    expect(isStalePage(new TypeError("t.reason.enqueueModel is not a function"))).toBe(true);
    expect(isStalePage(new Error('Failed to find Server Action "abc". This request might be from an older or newer deployment.'))).toBe(true);
    expect(isStalePage({ name: "ChunkLoadError" } as unknown)).toBe(false);
    expect(isStalePage(Object.assign(new Error("Loading chunk 123 failed."), { name: "ChunkLoadError" }))).toBe(true);
    expect(isStalePage("Connection closed.")).toBe(true);
    expect(isStalePage(new Error("boom"))).toBe(false);
  });

  it("says what happened, never the raw error", () => {
    expect(thrownError(new TypeError("Cannot read properties of null (reading 'enqueueModel')"))).toMatchObject({ code: "stale_page" });
    expect(thrownError(new TypeError("Failed to fetch"))).toMatchObject({ code: "network_error" });
    expect(thrownError(new Error("boom"))).toEqual({ code: "action_failed", message: expect.not.stringMatching(/boom/), status: 0 });
  });

  it("reloads at most once a minute", () => {
    const reload = jest.fn();
    expect(reloadOnce(1_000_000, reload)).toBe(true);
    expect(reloadOnce(1_000_000 + RELOAD_GAP_MS - 1, reload)).toBe(false);
    expect(reloadOnce(1_000_000 + RELOAD_GAP_MS, reload)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it("doesn't reload when storage is off (it couldn't stop a loop)", () => {
    const reload = jest.fn();
    const get = jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(reloadOnce(1, reload)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
    get.mockRestore();
  });
});
