/** @jest-environment jsdom */
import { answerQuestion, editUpdate, moderateContent, postUpdate } from "@/actions/content/content";
import { useAnswer, useModeration, useUpdates } from "@/hooks/content/useContent";
import { makeQuestion, makeUpdate } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/content/content", () => ({
  postUpdate: jest.fn(async () => ({ ok: true, data: null })),
  editUpdate: jest.fn(async () => ({ ok: true, data: null })),
  answerQuestion: jest.fn(async () => ({ ok: true, data: null })),
  moderateContent: jest.fn(async () => ({ ok: true, data: null })),
}));

const router = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

beforeEach(() => jest.clearAllMocks());

describe("useUpdates", () => {
  it("publishes a new update, then edits one", async () => {
    const { result } = renderHook(() => useUpdates("prd_1", "co_1"));
    act(() => result.current.startNew());
    act(() => result.current.form.setValue("title", "New shop"));
    act(() => result.current.form.setValue("body", "We opened a shop."));
    await act(() => result.current.form.submit());
    expect(postUpdate).toHaveBeenCalledWith("prd_1", { title: "New shop", body: "We opened a shop." }, "co_1");
    expect(result.current.notice).toMatch(/Published/);

    act(() => result.current.startEdit(makeUpdate()));
    expect(result.current.form.values).toEqual({ title: "New shop in Chattogram", body: "We opened a new shop." });
    expect(result.current.notice).toBeNull();
    await act(() => result.current.form.submit());
    expect(editUpdate).toHaveBeenCalledWith("prd_1", "upd_1", expect.any(Object), "co_1");
    expect(result.current.notice).toMatch(/Edited/);
  });
});

describe("useAnswer", () => {
  it("answers a new question, and edits an answer", async () => {
    const { result } = renderHook(() => useAnswer());
    await act(() => result.current.form.submit());
    expect(answerQuestion).not.toHaveBeenCalled();

    act(() => result.current.start(makeQuestion()));
    expect(result.current.editing).toBe(false);
    act(() => result.current.form.setValue("body", "In our Sylhet factory."));
    await act(() => result.current.form.submit());
    expect(answerQuestion).toHaveBeenCalledWith("q_1", { body: "In our Sylhet factory.", edit: false }, undefined);
    expect(result.current.notice).toMatch(/Answered/);

    act(() => result.current.start(makeQuestion({ answer: { body: "Sylhet.", answeredAt: "2026-11-21T15:00:00Z", editedAt: null, by: null, hidden: false } })));
    expect(result.current.editing).toBe(true);
    expect(result.current.form.values.body).toBe("Sylhet.");
    await act(() => result.current.form.submit());
    expect(answerQuestion).toHaveBeenLastCalledWith("q_1", { body: "Sylhet.", edit: true }, undefined);
    expect(result.current.notice).toMatch(/Edited/);
  });
});

describe("useModeration", () => {
  it("hides or shows what was chosen", async () => {
    const { result } = renderHook(() => useModeration());
    await act(() => result.current.form.submit());
    expect(moderateContent).not.toHaveBeenCalled();
    act(() => result.current.start({ kind: "answer", id: "q_1", hide: true, label: "this answer" }));
    act(() => result.current.form.setValue("reason", "Wrong."));
    await act(() => result.current.form.submit());
    expect(moderateContent).toHaveBeenCalledWith("answer", "q_1", { hide: true, reason: "Wrong." });
  });
});
