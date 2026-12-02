import { isTyping, moveTo, shortcutFor } from "@/lib/ui/shortcuts";

const press = (key: string, extra: Partial<{ ctrlKey: boolean; metaKey: boolean; altKey: boolean; repeat: boolean }> = {}) => ({
  key,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...extra,
});
const body = { tagName: "BODY" };

describe("shortcutFor", () => {
  it("reads the five keys", () => {
    expect(shortcutFor(press("/"), body)).toBe("search");
    expect(shortcutFor(press("j"), body)).toBe("next");
    expect(shortcutFor(press("k"), null)).toBe("previous");
    expect(shortcutFor(press("a"), body)).toBe("approve");
    expect(shortcutFor(press("r"), body)).toBe("reject");
    expect(shortcutFor(press("x"), body)).toBeNull();
    expect(shortcutFor(press("A"), body)).toBeNull();
  });

  it("leaves the browser's keys and held keys alone", () => {
    expect(shortcutFor(press("r", { ctrlKey: true }), body)).toBeNull();
    expect(shortcutFor(press("r", { metaKey: true }), body)).toBeNull();
    expect(shortcutFor(press("a", { altKey: true }), body)).toBeNull();
    expect(shortcutFor(press("j", { repeat: true }), body)).toBeNull();
  });

  it("does nothing while the person types", () => {
    expect(shortcutFor(press("a"), { tagName: "input" })).toBeNull();
    expect(shortcutFor(press("/"), { tagName: "TEXTAREA" })).toBeNull();
    expect(shortcutFor(press("j"), { tagName: "SELECT" })).toBeNull();
    expect(shortcutFor(press("r"), { tagName: "DIV", isContentEditable: true })).toBeNull();
  });
});

describe("isTyping", () => {
  it("knows fields from the rest", () => {
    expect(isTyping(null)).toBe(false);
    expect(isTyping({ tagName: "A" })).toBe(false);
    expect(isTyping({ tagName: "INPUT" })).toBe(true);
  });
});

describe("moveTo", () => {
  it("moves one row and stays at the ends", () => {
    expect(moveTo(-1, 3, "next")).toBe(0);
    expect(moveTo(-1, 3, "previous")).toBe(2);
    expect(moveTo(0, 3, "next")).toBe(1);
    expect(moveTo(2, 3, "next")).toBe(2);
    expect(moveTo(1, 3, "previous")).toBe(0);
    expect(moveTo(0, 3, "previous")).toBe(0);
    expect(moveTo(-1, 0, "next")).toBeNull();
  });
});
