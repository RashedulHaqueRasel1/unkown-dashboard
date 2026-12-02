import { answerQuestion, editUpdate, moderateContent, postUpdate } from "@/actions/content/content";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeQuestion, makeUpdate } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: () => true }));
jest.mock("@/lib/api/cookies", () => ({ readStepUpToken: jest.fn(async () => undefined) }));

const update = { title: " New shop ", body: " We opened a shop in Chattogram. " };

describe("content actions", () => {
  useApiMock();

  it("posts and edits updates, trimmed, as the company when asked", async () => {
    apiMock.succeedsWith(makeUpdate());
    await expect(postUpdate("prd_1", update, "co_1")).resolves.toMatchObject({ ok: true });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/products/prd_1/updates", method: "POST", data: { title: "New shop", body: "We opened a shop in Chattogram." }, actAsCompany: "co_1" });
    await editUpdate("prd_1", "upd 1", update);
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/products/prd_1/updates/upd%201", method: "PATCH", data: { title: "New shop", body: "We opened a shop in Chattogram." } });
  });

  it("checks updates before sending", async () => {
    await expect(postUpdate("prd_1", { title: "a", body: "b" })).resolves.toMatchObject({ error: { fields: { title: expect.any(String), body: expect.any(String) } } });
    await expect(editUpdate("prd_1", "upd_1", { title: "a", body: "b" })).resolves.toMatchObject({ error: { fields: { title: expect.any(String) } } });
    await expect(postUpdate("", update)).resolves.toMatchObject({ error: { code: "not_found", message: expect.stringMatching(/product/) } });
    await expect(editUpdate("", "upd_1", update)).resolves.toMatchObject({ error: { code: "not_found" } });
    await expect(editUpdate("prd_1", "", update)).resolves.toMatchObject({ error: { message: expect.stringMatching(/update/) } });
    expect(apiMock.callCount()).toBe(0);
  });

  it("answers a question, or edits the answer", async () => {
    apiMock.succeedsWith(makeQuestion());
    await answerQuestion("q_1", { body: " In our Sylhet factory. ", edit: false }, "co_1");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/questions/q_1/answer", method: "POST", data: { body: "In our Sylhet factory." }, actAsCompany: "co_1" });
    await answerQuestion("q_1", { body: "In our Sylhet factory.", edit: true });
    expect(apiMock.lastCall()).toMatchObject({ method: "PATCH" });
    await expect(answerQuestion("q_1", { body: "Yes.", edit: false })).resolves.toMatchObject({ error: { fields: { body: expect.any(String) } } });
    await expect(answerQuestion("", { body: "In our Sylhet factory.", edit: false })).resolves.toMatchObject({ error: { code: "not_found" } });
  });

  it("explains a second answer", async () => {
    apiMock.failsWith({ code: "already_answered" }, 409);
    await expect(answerQuestion("q_1", { body: "In our Sylhet factory.", edit: false })).resolves.toMatchObject({ error: { message: expect.stringMatching(/already answered/) } });
  });

  it("hides and shows content with a reason", async () => {
    apiMock.succeedsWith(undefined, 204);
    await expect(moderateContent("question", "q_1", { hide: true, reason: " Rude. " })).resolves.toEqual({ ok: true, data: null });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/content/question/q_1/hide", method: "POST", data: { reason: "Rude." } });
    await moderateContent("answer", "q_1", { hide: false, reason: "Fixed." });
    expect(apiMock.lastCall().endpoint).toBe("/admin/content/answer/q_1/unhide");
    await expect(moderateContent("update", "upd_1", { hide: true, reason: "" })).resolves.toMatchObject({ error: { fields: { reason: expect.any(String) } } });
    await expect(moderateContent("post" as never, "x", { hide: true, reason: "x" })).resolves.toMatchObject({ error: { code: "not_found" } });
  });
});
