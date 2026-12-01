/** @jest-environment jsdom */
import { useIdempotencyKey } from "@/hooks/shared/useIdempotencyKey";
import { act, renderHook } from "@/test/render-hook";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("useIdempotencyKey", () => {
  it("keeps the same key across renders, so a retry reuses it", () => {
    const { result, rerender } = renderHook(() => useIdempotencyKey());
    const first = result.current.key;
    expect(first).toMatch(UUID);
    rerender();
    expect(result.current.key).toBe(first);
  });

  it("makes a new key on renew, for a new attempt", () => {
    const { result } = renderHook(() => useIdempotencyKey());
    const first = result.current.key;
    act(() => result.current.renew());
    expect(result.current.key).toMatch(UUID);
    expect(result.current.key).not.toBe(first);
  });
});
