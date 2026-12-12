/** @jest-environment jsdom */
import { useCashRound } from "@/hooks/treasury/useCashRound";
import { act, renderHook } from "@/test/render-hook";
import type { RoundFunding } from "@/types/treasury";

const round = (productId: string): RoundFunding => ({
  productId,
  name: productId,
  round: 1,
  plan: "low_risk",
  raisedCents: 0,
  releasedCents: 0,
  repaidCents: 0,
  owedCents: 0,
  shortCents: 0,
  debtCents: 0,
  balanceCents: 0,
  releasableCents: 0,
  status: null,
  payoutAt: null,
});

describe("useCashRound", () => {
  it("starts on the first round and follows the choice", () => {
    const { result } = renderHook(() => useCashRound([round("a"), round("b")]));
    expect(result.current.round?.productId).toBe("a");
    act(() => result.current.choose("b"));
    expect(result.current.round?.productId).toBe("b");
    act(() => result.current.choose("gone"));
    expect(result.current.round?.productId).toBe("a");
  });

  it("has no round when the company has none", () => {
    expect(renderHook(() => useCashRound([])).result.current.round).toBeNull();
  });
});
