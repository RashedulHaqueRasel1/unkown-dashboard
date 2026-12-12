/** @jest-environment jsdom */
import { useEyeChecks, usePhotoViewer } from "@/hooks/investors/useKyc";
import { act, renderHook } from "@/test/render-hook";

jest.mock("next/navigation", () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock("@/actions/investors/kyc", () => ({ approveKyc: jest.fn(), rejectKyc: jest.fn(), revokeKyc: jest.fn() }));

describe("usePhotoViewer", () => {
  it("opens, wraps around, and starts each photo upright and fitted", () => {
    const { result } = renderHook(() => usePhotoViewer(3));
    expect(result.current.open).toBeNull();
    act(() => result.current.show(0));
    act(() => result.current.rotate());
    act(() => result.current.toggleZoom());
    expect(result.current).toMatchObject({ open: 0, rotation: 90, zoomed: true });
    act(() => result.current.previous());
    expect(result.current).toMatchObject({ open: 2, rotation: 0, zoomed: false });
    act(() => result.current.next());
    expect(result.current.open).toBe(0);
    act(() => result.current.close());
    expect(result.current.open).toBeNull();
  });

  it("turns full circle, and does nothing to move while closed or empty", () => {
    const { result } = renderHook(() => usePhotoViewer(2));
    act(() => result.current.next());
    expect(result.current.open).toBeNull();
    act(() => result.current.show(1));
    for (let i = 0; i < 4; i++) act(() => result.current.rotate());
    expect(result.current.rotation).toBe(0);

    const empty = renderHook(() => usePhotoViewer(0));
    act(() => empty.result.current.show(0));
    expect(empty.result.current.open).toBeNull();
  });
});

describe("useEyeChecks", () => {
  it("ticks and unticks, counting only the listed checks", () => {
    const { result } = renderHook(() => useEyeChecks(["name", "face"]));
    act(() => result.current.toggle("name"));
    expect(result.current).toMatchObject({ done: 1, total: 2 });
    expect(result.current.isTicked("name")).toBe(true);
    act(() => result.current.toggle("name"));
    expect(result.current.isTicked("name")).toBe(false);
    expect(result.current.done).toBe(0);
  });
});
