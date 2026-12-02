/** @jest-environment jsdom */
import { confirmStepUp } from "@/actions/auth/step-up";
import { countRecipients, sendMessage } from "@/actions/messages/messages";
import { useNewMessage } from "@/hooks/messages/useMessages";
import { makeApiError, makeSentMessage } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/messages/messages", () => ({ countRecipients: jest.fn(), sendMessage: jest.fn() }));
jest.mock("@/actions/auth/step-up", () => ({ confirmStepUp: jest.fn() }));

const router = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

const ok = <T,>(data: T) => ({ ok: true as const, data });
const stepUp = { ok: false as const, error: makeApiError({ code: "step_up_required", status: 403 }) };
const products = [{ id: "prd_1", slug: "tea-blend" }];

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(confirmStepUp).mockResolvedValue(ok({ expiresAt: new Date(Date.now() + 5 * 60_000).toISOString() }));
});

describe("useNewMessage", () => {
  it("counts first, then sends with a code and one key", async () => {
    jest.mocked(countRecipients).mockResolvedValue(ok({ recipientCount: 214 }));
    jest.mocked(sendMessage).mockResolvedValueOnce(stepUp).mockResolvedValue(ok(makeSentMessage()));
    const { result } = renderHook(() => useNewMessage(products));
    act(() => result.current.form.open());
    act(() => result.current.setAudience("product_investors"));
    expect(result.current.links.map((l) => l.value)).toEqual(["none", "product"]);
    act(() => result.current.form.setValues((v) => ({ ...v, productId: "prd_1", link: "product", title: "Factory update", body: "Safe." })));
    expect(result.current.titleLeft).toBe(60 - "Factory update".length);
    expect(result.current.bodyLeft).toBe(135);
    expect(result.current.form.ready).toBe(false);

    await act(() => result.current.form.check());
    expect(countRecipients).toHaveBeenCalledWith(expect.objectContaining({ productId: "prd_1" }), "tea-blend");
    expect(result.current.form.preview).toEqual({ recipientCount: 214 });
    expect(result.current.form.ready).toBe(true);

    await act(() => result.current.form.submit());
    act(() => result.current.form.setCode("123456"));
    await act(() => result.current.form.submit());
    const sends = jest.mocked(sendMessage).mock.calls;
    expect(sends).toHaveLength(2);
    expect(sends[0][1]).toBe("tea-blend");
    expect(sends[0][2]).toBe(sends[1][2]);
    expect(result.current.notice).toBe("Sent to 214 investors.");

    act(() => result.current.form.open());
    expect(result.current.notice).toBeNull();
  });

  it("drops a link that no longer fits, and knows no slug for an unknown product", async () => {
    jest.mocked(countRecipients).mockResolvedValue(ok({ recipientCount: 1 }));
    jest.mocked(sendMessage).mockResolvedValue(ok(makeSentMessage({ recipientCount: 1 })));
    const { result } = renderHook(() => useNewMessage(products));
    act(() => result.current.form.open());
    act(() => result.current.setAudience("kyc_rejected"));
    act(() => result.current.form.setValue("link", "kyc"));
    act(() => result.current.setAudience("kyc_not_started"));
    expect(result.current.form.values.link).toBe("kyc");
    act(() => result.current.setAudience("all"));
    expect(result.current.form.values.link).toBe("none");
    act(() => result.current.form.setValue("productId", "prd_9"));
    await act(() => result.current.form.check());
    expect(countRecipients).toHaveBeenLastCalledWith(expect.anything(), null);
    await act(() => result.current.form.submit());
    expect(result.current.notice).toBe("Sent to 1 investor.");
  });
});
