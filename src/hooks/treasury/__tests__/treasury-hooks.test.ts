/** @jest-environment jsdom */
import { confirmStepUp } from "@/actions/auth/step-up";
import { moveReserve, recordCompanyReceived, recordCompanySent, reverseEntry } from "@/actions/treasury/treasury";
import { useCompanyFunding, useEntryReverse, useReserveMove } from "@/hooks/treasury/useTreasury";
import { makeApiError, makeLedgerEntry } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/treasury/treasury", () => ({ moveReserve: jest.fn(), recordCompanySent: jest.fn(), recordCompanyReceived: jest.fn(), reverseEntry: jest.fn() }));
jest.mock("@/actions/auth/step-up", () => ({ confirmStepUp: jest.fn() }));

const router = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

const ok = <T,>(data: T) => ({ ok: true as const, data });
const stepUp = { ok: false as const, error: makeApiError({ code: "step_up_required", status: 403 }) };
const NOW = Date.parse("2026-12-02T10:00:00Z");

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(confirmStepUp).mockResolvedValue(ok({ expiresAt: new Date(Date.now() + 5 * 60_000).toISOString() }));
});

describe("useReserveMove", () => {
  it("records a top-up with a code, one key per attempt", async () => {
    jest.mocked(moveReserve).mockResolvedValueOnce(stepUp).mockResolvedValue(ok(makeLedgerEntry()));
    const { result } = renderHook(() => useReserveMove("top_up"));
    act(() => result.current.form.open());
    act(() => result.current.form.setValue("amount", "50,000"));
    await act(() => result.current.form.submit());
    act(() => result.current.form.setCode("123456"));
    await act(() => result.current.form.submit());
    const mock = jest.mocked(moveReserve);
    expect(mock).toHaveBeenCalledTimes(2);
    expect(mock.mock.calls[0][0]).toBe("top_up");
    expect(mock.mock.calls[0][2]).toBe(mock.mock.calls[1][2]);
    expect(result.current.notice).toBe("Added to the reserve fund. $50,000.00 is in the ledger.");

    act(() => result.current.form.open());
    expect(result.current.notice).toBeNull();
    await act(() => result.current.form.submit());
    expect(mock.mock.calls[2][2]).not.toBe(mock.mock.calls[0][2]);
  });
});

describe("useCompanyFunding", () => {
  it("records money sent and received", async () => {
    jest.mocked(recordCompanySent).mockResolvedValue(ok(makeLedgerEntry({ type: "company_sent", amountCents: 3000000 })));
    jest.mocked(recordCompanyReceived).mockResolvedValue(ok(makeLedgerEntry({ type: "company_received", amountCents: 18600 })));
    const { result } = renderHook(() => useCompanyFunding("co_1", NOW));
    act(() => result.current.sent.open());
    expect(result.current.sent.values.sentOn).toBe("2026-12-02");
    await act(() => result.current.sent.submit());
    expect(recordCompanySent).toHaveBeenCalledWith("co_1", expect.objectContaining({ asset: "USDT" }), expect.any(String));
    expect(result.current.notice).toBe("Recorded $30,000.00 sent from the reserve fund.");

    act(() => result.current.received.open());
    expect(result.current.notice).toBeNull();
    await act(() => result.current.received.submit());
    expect(recordCompanyReceived).toHaveBeenCalledWith("co_1", expect.objectContaining({ byCrypto: true }), expect.any(String));
    expect(result.current.notice).toBe("Recorded $186.00 received into the reserve fund.");
  });
});

describe("useEntryReverse", () => {
  it("reverses an entry with a reason", async () => {
    jest.mocked(reverseEntry).mockResolvedValue(ok(makeLedgerEntry({ type: "reversal", amountCents: 5000000 })));
    const { result } = renderHook(() => useEntryReverse("led_1"));
    act(() => result.current.form.open());
    act(() => result.current.form.setValue("reason", "Typed twice."));
    await act(() => result.current.form.submit());
    expect(reverseEntry).toHaveBeenCalledWith("led_1", "Typed twice.");
    expect(result.current.notice).toBe("Reversed with an opposite entry of $50,000.00.");
  });
});
