/** @jest-environment jsdom */
import { SEARCH_DELAY_MS, useListSearch } from "@/hooks/tables/useListSearch";
import { act, renderHook } from "@/test/render-hook";

const router = { replace: jest.fn(), push: jest.fn(), refresh: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

const query = { status: null, q: null, sort: null, cursor: "c3", limit: 25, filters: { country: "BD" } };

describe("useListSearch, live", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    router.replace.mockClear();
  });
  afterEach(() => jest.useRealTimers());

  it("searches once typing pauses, from the first page", () => {
    const { result } = renderHook(() => useListSearch("/investors", query));
    act(() => result.current.type("am"));
    act(() => result.current.type("amina"));
    expect(router.replace).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(SEARCH_DELAY_MS));
    expect(router.replace).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenLastCalledWith("/investors?q=amina&country=BD", { scroll: false });
  });

  it("doesn't search again for what's already shown, and Enter cancels the wait", () => {
    const { result } = renderHook(() => useListSearch("/investors", { ...query, q: "sun" }));
    act(() => result.current.type(" sun "));
    act(() => jest.advanceTimersByTime(SEARCH_DELAY_MS));
    expect(router.replace).not.toHaveBeenCalled();
    act(() => result.current.type("moon"));
    act(() => result.current.submit());
    act(() => jest.advanceTimersByTime(SEARCH_DELAY_MS));
    expect(router.replace).toHaveBeenCalledTimes(1);
  });

  it("clears everything, and changes the page size", () => {
    const { result, unmount } = renderHook(() => useListSearch("/investors", { ...query, q: "x", sort: "name" }));
    act(() => result.current.reset());
    expect(result.current.q).toBe("");
    expect(router.replace).toHaveBeenLastCalledWith("/investors", { scroll: false });
    act(() => result.current.pageSize(50));
    expect(router.replace).toHaveBeenLastCalledWith("/investors?q=x&sort=name&country=BD&limit=50", { scroll: false });
    act(() => result.current.type("later"));
    unmount();
    act(() => jest.advanceTimersByTime(SEARCH_DELAY_MS));
    expect(router.replace).toHaveBeenCalledTimes(2);
  });
});
