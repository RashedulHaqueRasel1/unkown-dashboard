/** @jest-environment jsdom */
import { confirmStepUp } from "@/actions/auth/step-up";
import { commitImport, importSales, previewCorrection, releaseSales, requestCorrection, saveSales } from "@/actions/sales/sales";
import { editCandle, previewCandle, previewFormula, previewRecalculate, recalculate, saveFormula } from "@/actions/sales/unit-value";
import { useCorrection, useRelease, useSalesData, useSalesEntry, useSalesImport } from "@/hooks/sales/useSales";
import { useCandleEdit, useFormula, useRecalculate } from "@/hooks/sales/useUnitValue";
import { makeApiError, makeCandle, makeFormula, makeRequest, makeSalesImport, makeSalesRow, makeSettlement } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";
import type { ChangeEvent } from "react";

jest.mock("@/actions/sales/sales", () => ({
  saveSales: jest.fn(),
  importSales: jest.fn(),
  commitImport: jest.fn(),
  releaseSales: jest.fn(async () => ({ ok: true, data: null })),
  previewCorrection: jest.fn(),
  requestCorrection: jest.fn(),
  getCorrectionPreview: jest.fn(),
}));
jest.mock("@/actions/sales/unit-value", () => ({
  previewFormula: jest.fn(),
  saveFormula: jest.fn(),
  previewCandle: jest.fn(),
  editCandle: jest.fn(),
  previewRecalculate: jest.fn(),
  recalculate: jest.fn(),
}));
jest.mock("@/actions/auth/step-up", () => ({ confirmStepUp: jest.fn() }));

const router = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

const ok = <T,>(data: T) => ({ ok: true as const, data });
const NOW = Date.parse("2026-12-02T15:17:00Z");
const pick = (file: File | null) => ({ target: { files: file ? [file] : [] } }) as unknown as ChangeEvent<HTMLInputElement>;
const csv = new File(["period\n"], "sales.csv", { type: "text/csv" });
const say = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(confirmStepUp).mockResolvedValue(ok({ expiresAt: new Date(Date.now() + 5 * 60_000).toISOString() }));
});

describe("useSalesEntry", () => {
  it("adds the last ended period, as cents, and says when it is published", async () => {
    jest.mocked(saveSales).mockResolvedValue(ok(makeSalesRow({ period: "2026-12-02T14:00:00Z", interval: "1h" })));
    const { result } = renderHook(() => useSalesEntry("prd_1", { interval: "1h", companyId: "co_1", now: NOW, say }));
    act(() => result.current.startAdd());
    expect(result.current.form.values.period).toBe("2026-12-02T20:00");
    act(() => result.current.form.setValue("unitsSold", "12"));
    await act(() => result.current.form.submit());
    expect(saveSales).toHaveBeenCalledWith("prd_1", { period: "2026-12-02T14:00:00Z", values: expect.objectContaining({ unitsSold: "12" }), interval: "1h" }, "co_1");
    expect(say).toHaveBeenLastCalledWith(expect.stringMatching(/Investors see it now/));
    expect(router.refresh).toHaveBeenCalled();
  });

  it("refuses a period that isn't one, and edits a saved row in place", async () => {
    const { result } = renderHook(() => useSalesEntry("prd_1", { interval: "1d", now: NOW, say }));
    act(() => result.current.startAdd());
    act(() => result.current.form.setValue("period", "soon"));
    await act(() => result.current.form.submit());
    expect(result.current.form.fieldErrors).toEqual({ period: "Choose a day." });
    expect(saveSales).not.toHaveBeenCalled();

    const flagged = makeSalesRow({ flag: { code: "unusual_value", message: "Revenue is 4× the 30-day average." } });
    jest.mocked(saveSales).mockResolvedValue(ok(flagged));
    act(() => result.current.startEdit(makeSalesRow()));
    expect(result.current.form.values).toMatchObject({ period: "2026-12-01", revenue: "1405.00" });
    await act(() => result.current.form.submit());
    expect(saveSales).toHaveBeenCalledWith("prd_1", expect.objectContaining({ period: "2026-12-01T00:00:00Z" }), undefined);
    expect(say).toHaveBeenLastCalledWith(expect.stringMatching(/payouts wait/));
  });
});

describe("useSalesImport", () => {
  it("checks the chosen file, previews it, and saves the good rows", async () => {
    jest.mocked(importSales).mockResolvedValue(ok(makeSalesImport()));
    jest.mocked(commitImport).mockResolvedValue(ok(makeSalesImport({ committedAt: "2026-12-02T15:20:00Z" })));
    const { result } = renderHook(() => useSalesImport("prd_1", { companyId: "co_1", say }));
    act(() => result.current.open());
    expect(result.current.isOpen).toBe(true);

    await act(() => result.current.check());
    expect(result.current.error).toMatch(/Choose a CSV/);
    act(() => result.current.choose(pick(new File(["x"], "a.xlsx", { type: "application/zip" }))));
    expect(result.current.error).toMatch(/\.csv/);
    act(() => result.current.choose(pick(null)));
    expect(result.current.error).toBeNull();

    act(() => result.current.choose(pick(csv)));
    expect(result.current.fileName).toBe("sales.csv");
    await act(() => result.current.check());
    expect(importSales).toHaveBeenCalledWith("prd_1", expect.any(FormData), "co_1");
    expect(result.current.preview?.importId).toBe("imp_3");

    await act(() => result.current.commit());
    expect(commitImport).toHaveBeenCalledWith("prd_1", "imp_3", "co_1");
    expect(say).toHaveBeenLastCalledWith(expect.stringMatching(/^Saved \d+ rows from the file/));
    expect(result.current.isOpen).toBe(false);
    expect(router.refresh).toHaveBeenCalled();
  });

  it("shows upload errors, and starts over when the upload expired", async () => {
    const { result } = renderHook(() => useSalesImport("prd_1", { say }));
    await act(() => result.current.commit());
    expect(commitImport).not.toHaveBeenCalled();

    jest.mocked(importSales).mockResolvedValueOnce({ ok: false, error: makeApiError({ code: "validation_failed", fields: { file: "Too many rows." } }) });
    act(() => result.current.choose(pick(csv)));
    await act(() => result.current.check());
    expect(result.current.error).toBe("Too many rows.");
    jest.mocked(importSales).mockResolvedValueOnce({ ok: false, error: makeApiError({ message: "Down." }) });
    await act(() => result.current.check());
    expect(result.current.error).toBe("Down.");

    jest.mocked(importSales).mockResolvedValue(ok(makeSalesImport()));
    await act(() => result.current.check());
    jest.mocked(commitImport).mockResolvedValueOnce({ ok: false, error: makeApiError({ code: "server_error", message: "Try again." }) });
    await act(() => result.current.commit());
    expect(result.current.error).toBe("Try again.");
    expect(result.current.preview).not.toBeNull();
    jest.mocked(commitImport).mockResolvedValueOnce({ ok: false, error: makeApiError({ code: "import_expired", message: "Upload again." }) });
    await act(() => result.current.commit());
    expect(result.current.preview).toBeNull();

    act(() => result.current.again());
    expect(result.current.fileName).toBeNull();
    act(() => result.current.close());
  });
});

describe("useCorrection", () => {
  const locked = makeSalesRow({ lockedAt: "2026-12-02T00:00:00Z" });

  it("sends an owner's correction as a request, without a preview", async () => {
    jest.mocked(requestCorrection).mockResolvedValue(ok({ kind: "request" as const, request: makeRequest({ type: "correction" }) }));
    const { result } = renderHook(() => useCorrection("prd_1", { interval: "1d", direct: false, say }));
    act(() => result.current.start(locked));
    expect(result.current.form.ready).toBe(true);
    expect(result.current.form.values).toMatchObject({ revenue: "1405.00", reason: "" });
    act(() => result.current.form.setValue("reason", "Reported twice."));
    await act(() => result.current.form.submit());
    expect(requestCorrection).toHaveBeenCalledWith("prd_1", { period: locked.period, values: expect.objectContaining({ reason: "Reported twice." }), reason: "Reported twice.", interval: "1d" }, undefined);
    expect(say).toHaveBeenLastCalledWith(expect.stringMatching(/An admin checks/));
  });

  it("shows an admin the effect first, and drops it when a value changes", async () => {
    jest.mocked(previewCorrection).mockResolvedValue(ok(makeSettlement()));
    jest.mocked(requestCorrection).mockResolvedValueOnce({ ok: false, error: makeApiError({ code: "step_up_required", status: 403 }) });
    jest.mocked(requestCorrection).mockResolvedValueOnce(ok({ kind: "applied" as const, row: null }));
    const { result } = renderHook(() => useCorrection("prd_1", { interval: "1d", companyId: "co_1", direct: true, say }));
    act(() => result.current.start(locked));
    expect(result.current.form.ready).toBe(false);
    await act(() => result.current.form.check());
    expect(previewCorrection).toHaveBeenCalledWith("prd_1", expect.objectContaining({ period: locked.period }), "co_1");
    expect(result.current.form.preview?.investmentsAffected).toBe(96);
    expect(result.current.form.ready).toBe(true);

    act(() => result.current.form.setValue("profit", "200.00"));
    expect(result.current.form.preview).toBeNull();
    await act(() => result.current.form.check());

    await act(() => result.current.form.submit());
    expect(result.current.form.askingCode).toBe(true);
    act(() => result.current.form.setCode("123456"));
    await act(() => result.current.form.submit());
    expect(requestCorrection).toHaveBeenCalledTimes(2);
    expect(say).toHaveBeenLastCalledWith(expect.stringMatching(/Corrected/));
  });

  it("puts preview errors next to their fields, or on top", async () => {
    const { result } = renderHook(() => useCorrection("prd_1", { interval: "1d", direct: true, say }));
    act(() => result.current.start(locked));
    jest.mocked(previewCorrection).mockResolvedValueOnce({ ok: false, error: makeApiError({ code: "validation_failed", fields: { reason: "Write a reason." } }) });
    await act(() => result.current.form.check());
    expect(result.current.form.fieldErrors).toEqual({ reason: "Write a reason." });
    jest.mocked(previewCorrection).mockResolvedValueOnce({ ok: false, error: makeApiError({ message: "Down." }) });
    await act(() => result.current.form.check());
    expect(result.current.form.error).toBe("Down.");
  });
});

describe("useRelease", () => {
  it("releases the chosen row with a reason", async () => {
    const { result } = renderHook(() => useRelease("prd_1", say));
    await act(() => result.current.form.submit());
    expect(releaseSales).not.toHaveBeenCalled();
    expect(result.current.form.error).toMatch(/Choose a period/);
    act(() => result.current.start(makeSalesRow()));
    act(() => result.current.form.setValue("reason", "Checked."));
    await act(() => result.current.form.submit());
    expect(releaseSales).toHaveBeenCalledWith("prd_1", "2026-12-01T00:00:00Z", "Checked.");
    expect(say).toHaveBeenLastCalledWith(expect.stringMatching(/^Released 1 Dec 2026\. Payouts waiting/));
  });
});

describe("useSalesData", () => {
  it("shows the latest dialog's message, and clears it when another opens", async () => {
    jest.mocked(saveSales).mockResolvedValue(ok(makeSalesRow()));
    jest.mocked(requestCorrection).mockResolvedValue(ok({ kind: "request" as const, request: makeRequest({ type: "correction" }) }));
    const { result } = renderHook(() => useSalesData("prd_1", { interval: "1d", now: NOW, direct: false }));
    act(() => result.current.entry.startEdit(makeSalesRow()));
    await act(() => result.current.entry.form.submit());
    expect(result.current.notice).toMatch(/^Saved/);

    act(() => result.current.release.start(makeSalesRow()));
    expect(result.current.notice).toBeNull();
    act(() => result.current.release.form.setValue("reason", "Checked."));
    await act(() => result.current.release.form.submit());
    expect(result.current.notice).toMatch(/^Released/);

    act(() => result.current.fix.start(makeSalesRow({ lockedAt: "2026-12-02T00:00:00Z" })));
    expect(result.current.notice).toBeNull();
    act(() => result.current.fix.form.setValue("reason", "Reported twice."));
    await act(() => result.current.fix.form.submit());
    expect(result.current.notice).toMatch(/Correction sent/);

    act(() => result.current.upload.open());
    expect(result.current.notice).toBeNull();
  });
});

describe("useFormula", () => {
  it("previews the change, saves it, and keeps the usual limit per interval", async () => {
    jest.mocked(previewFormula).mockResolvedValue(ok({ current: [], proposed: [], runningInvestmentsAffected: 2 }));
    jest.mocked(saveFormula).mockResolvedValue(ok(makeFormula()));
    const { result } = renderHook(() => useFormula("prd_1", makeFormula(), { marginSet: true, now: NOW }));
    act(() => result.current.form.open());
    act(() => result.current.setInterval("1d"));
    expect(result.current.form.values).toMatchObject({ interval: "1d", maxChangePercent: "10" });
    act(() => result.current.form.setValue("maxChangePercent", "5"));
    act(() => result.current.setInterval("1h"));
    expect(result.current.form.values.maxChangePercent).toBe("5");

    await act(() => result.current.form.check());
    expect(previewFormula).toHaveBeenCalledWith("prd_1", expect.objectContaining({ interval: "1h" }), { marginSet: true });
    await act(() => result.current.form.submit());
    expect(saveFormula).toHaveBeenCalled();
    expect(result.current.notice).toMatch(/Saved/);
  });
});

describe("useCandleEdit", () => {
  it("edits the chosen candle, telling the action whether a payout used it", async () => {
    jest.mocked(previewCandle).mockResolvedValue(ok({ preview: makeSettlement(), candles: [] }));
    jest.mocked(editCandle).mockResolvedValue(ok(makeCandle({ source: "manual" })));
    const { result } = renderHook(() => useCandleEdit("prd_1"));
    await act(() => result.current.form.check());
    expect(previewCandle).toHaveBeenCalledWith("prd_1", "", expect.objectContaining({ usedInPayouts: false }));

    act(() => result.current.start(makeCandle()));
    expect(result.current.form.values).toMatchObject({ o: "121.1", c: "121.38", settlePayouts: "" });
    await act(() => result.current.form.check());
    expect(previewCandle).toHaveBeenLastCalledWith("prd_1", "2026-11-30T00:00:00Z", expect.objectContaining({ usedInPayouts: true }));
    await act(() => result.current.form.submit());
    expect(editCandle).toHaveBeenCalledWith("prd_1", "2026-11-30T00:00:00Z", expect.objectContaining({ o: "121.1" }));
  });
});

describe("useRecalculate", () => {
  it("starts from the range shown, previews, then runs", async () => {
    jest.mocked(previewRecalculate).mockResolvedValue(ok({ preview: makeSettlement(), candles: [] }));
    jest.mocked(recalculate).mockResolvedValue(ok(null));
    const { result } = renderHook(() => useRecalculate("prd_1", { from: "2026-11-03T00:00:00Z", to: "2026-12-03T00:00:00Z" }));
    expect(result.current.form.values).toMatchObject({ from: "2026-11-03T06:00", to: "2026-12-03T06:00" });
    await act(() => result.current.form.check());
    await act(() => result.current.form.submit());
    expect(recalculate).toHaveBeenCalledWith("prd_1", expect.objectContaining({ from: "2026-11-03T06:00" }));
    expect(result.current.notice).toMatch(/Recalculated/);
  });
});
