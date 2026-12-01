import { checked } from "@/lib/api/contract";
import { integer, object } from "@/lib/api/decode";

const shape = object({ count: integer });

describe("checked", () => {
  let log: jest.SpyInstance;
  beforeEach(() => {
    log = jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => log.mockRestore());

  it("passes a matching response through, decoded", () => {
    const res = checked({ ok: true, status: 200, data: { count: 3, extra: 1 }, durationMs: 5 }, shape, "GET /x");
    expect(res).toEqual({ ok: true, status: 200, data: { count: 3 }, durationMs: 5 });
    expect(log).not.toHaveBeenCalled();
  });

  it("turns a mismatch into a contract_mismatch error and logs the field", () => {
    const res = checked({ ok: true, status: 200, data: { count: "3" }, durationMs: 5 }, shape, "GET /x");
    expect(res).toMatchObject({ ok: false, status: 502, error: { code: "contract_mismatch" } });
    expect(log).toHaveBeenCalledWith("[api contract] GET /x $.count: expected integer, got string");
  });

  it("leaves an API error untouched", () => {
    const failed = { ok: false as const, status: 500, error: { code: "server_error", message: "x" }, durationMs: 1 };
    expect(checked(failed, shape, "GET /x")).toBe(failed);
  });
});
