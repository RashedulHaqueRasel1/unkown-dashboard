import { answerError, charactersLeft, isLateQuestion, questionOrder, updateErrors } from "@/lib/content/form";
import { makeQuestion } from "@/test/factories";

const NOW = Date.parse("2026-12-02T15:00:00Z");
const answer = { body: "In Sylhet.", answeredAt: "2026-11-21T15:00:00Z", editedAt: null, by: null, hidden: false };

describe("content form", () => {
  it("checks an update's title and body", () => {
    expect(updateErrors({ title: "New shop", body: "We opened a shop." })).toEqual({});
    expect(updateErrors({ title: " a ", body: "short" })).toEqual({ title: expect.stringMatching(/at least 3/), body: expect.stringMatching(/at least 10/) });
    expect(updateErrors({ title: "x".repeat(81), body: "x".repeat(5001) })).toEqual({ title: expect.stringMatching(/80/), body: expect.stringMatching(/5,000/) });
    expect(updateErrors(undefined as never)).toEqual({ title: expect.any(String), body: expect.any(String) });
  });

  it("checks an answer", () => {
    expect(answerError("In our Sylhet factory.")).toBeNull();
    expect(answerError("Yes.")).toMatch(/at least 10/);
    expect(answerError(42)).toMatch(/at least 10/);
    expect(answerError("x".repeat(2001))).toMatch(/2,000/);
  });

  it("marks questions waiting over 48 hours", () => {
    expect(isLateQuestion(makeQuestion({ askedAt: "2026-11-30T14:00:00Z" }), NOW)).toBe(true);
    expect(isLateQuestion(makeQuestion({ askedAt: "2026-12-01T14:00:00Z" }), NOW)).toBe(false);
    expect(isLateQuestion(makeQuestion({ askedAt: "2026-11-01T00:00:00Z", answer }), NOW)).toBe(false);
  });

  it("orders unanswered first, then oldest", () => {
    const list = [
      makeQuestion({ id: "a", askedAt: "2026-11-02T00:00:00Z", answer }),
      makeQuestion({ id: "b", askedAt: "2026-11-03T00:00:00Z" }),
      makeQuestion({ id: "c", askedAt: "2026-11-01T00:00:00Z" }),
      makeQuestion({ id: "d", askedAt: "2026-11-01T00:00:00Z", answer }),
    ];
    expect([...list].sort(questionOrder).map((q) => q.id)).toEqual(["c", "b", "d", "a"]);
  });

  it("counts characters only near the limit", () => {
    expect(charactersLeft("hi", 2000)).toBeNull();
    expect(charactersLeft("x".repeat(1990), 2000)).toBe("10 characters left");
    expect(charactersLeft("x".repeat(85), 80)).toBe("5 characters too many");
  });
});
