import { countRecipients, sendMessage } from "@/actions/messages/messages";
import { emptyMessage } from "@/lib/messages/form";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeSentMessage } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: () => true }));
jest.mock("@/lib/api/cookies", () => ({ readStepUpToken: jest.fn(async () => "stp_1") }));

const input = { ...emptyMessage(), audience: "product_investors" as const, productId: "prd_1", title: "Factory update", body: "Your money is safe.", link: "product" as const };

describe("messages", () => {
  useApiMock();

  it("counts who would get it, sending nothing", async () => {
    apiMock.succeedsWith({ recipientCount: 214 });
    await expect(countRecipients(input, "tea-blend")).resolves.toEqual({ ok: true, data: { recipientCount: 214 } });
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/admin/messages",
      method: "POST",
      data: { audience: { type: "product_investors", productId: "prd_1" }, title: "Factory update", body: "Your money is safe.", link: { kind: "product", id: "tea-blend" }, dryRun: true },
    });
  });

  it("sends it with a code and a key", async () => {
    apiMock.succeedsWith(makeSentMessage());
    await expect(sendMessage(input, "tea-blend", "key_1")).resolves.toMatchObject({ ok: true, data: { recipientCount: 214 } });
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/admin/messages", method: "POST", stepUpToken: "stp_1", idempotencyKey: "key_1" });
    expect(apiMock.lastCall().data).not.toHaveProperty("dryRun");
  });

  it("checks the message before the API", async () => {
    const calls = apiMock.callCount();
    await expect(countRecipients(undefined as never, null)).resolves.toMatchObject({ error: { fields: { audience: expect.any(String), title: expect.any(String), body: expect.any(String) } } });
    await expect(sendMessage(input, null, "k")).resolves.toMatchObject({ error: { fields: { link: expect.stringMatching(/no page for investors/) } } });
    await expect(sendMessage({ ...input, title: "" }, 42 as never, "k")).resolves.toMatchObject({ error: { fields: { title: expect.any(String), link: expect.any(String) } } });
    expect(apiMock.callCount()).toBe(calls);
  });
});
