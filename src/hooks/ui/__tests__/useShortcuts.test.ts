/** @jest-environment jsdom */
import { runShortcut, useShortcuts } from "@/hooks/ui/useShortcuts";
import { renderHook } from "@/test/render-hook";

// jsdom has no layout: treat an element as shown unless it (or a parent) is `hidden`.
beforeAll(() => {
  jest.spyOn(HTMLElement.prototype, "getClientRects").mockImplementation(function (this: HTMLElement) {
    return { length: this.closest("[hidden]") ? 0 : 1 } as DOMRectList;
  });
});
afterAll(() => jest.restoreAllMocks());

const page = (html: string) => {
  document.body.innerHTML = `<main id="main">${html}</main>`;
  return document.getElementById("main")!;
};
const key = (k: string, target: EventTarget = document.body) => {
  const event = new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
};

describe("runShortcut", () => {
  it("moves between the rows the person can see", () => {
    const main = page(`<a href="/1" data-shortcut="row">1</a><a href="/x" data-shortcut="row" hidden>x</a><a href="/2" data-shortcut="row">2</a>`);
    const [first, , second] = Array.from(main.querySelectorAll("a"));
    expect(runShortcut("next", main, document.body)).toBe(true);
    expect(document.activeElement).toBe(first);
    expect(runShortcut("next", main, document.activeElement)).toBe(true);
    expect(document.activeElement).toBe(second);
    expect(runShortcut("previous", main, document.activeElement)).toBe(true);
    expect(document.activeElement).toBe(first);
  });

  it("does nothing on a page without rows", () => {
    expect(runShortcut("next", page(""), null)).toBe(false);
  });

  it("presses the one Approve or Reject button, never one of several or a disabled one", () => {
    const approve = jest.fn();
    const main = page(`<button data-shortcut="approve">Approve</button><button data-shortcut="reject" disabled>Reject</button>`);
    main.querySelector("button")!.addEventListener("click", approve);
    expect(runShortcut("approve", main, null)).toBe(true);
    expect(approve).toHaveBeenCalledTimes(1);
    expect(runShortcut("reject", main, null)).toBe(false);

    const two = page(`<button data-shortcut="approve">A</button><button data-shortcut="approve">B</button>`);
    expect(runShortcut("approve", two, null)).toBe(false);
  });

  it("jumps to the search box", () => {
    const main = page(`<input type="search" data-shortcut="search" />`);
    expect(runShortcut("search", main, null)).toBe(true);
    expect(document.activeElement).toBe(main.querySelector("input"));
    expect(runShortcut("search", page(""), null)).toBe(false);
  });
});

describe("useShortcuts", () => {
  it("acts on a key and stops the browser's own use of it", () => {
    const main = page(`<input type="search" data-shortcut="search" /><a href="/1" data-shortcut="row">1</a>`);
    const { unmount } = renderHook(() => useShortcuts());
    expect(key("/").defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(main.querySelector("input"));

    // Typing "j" in the search box is text, not a shortcut.
    expect(key("j", main.querySelector("input")!).defaultPrevented).toBe(false);
    // A key with nothing to do on the page is left alone.
    expect(key("a").defaultPrevented).toBe(false);
    expect(key("x").defaultPrevented).toBe(false);

    unmount();
    (document.activeElement as HTMLElement).blur();
    expect(key("j").defaultPrevented).toBe(false);
  });

  it("does nothing while a dialog is open", () => {
    page(`<a href="/1" data-shortcut="row">1</a><dialog open></dialog>`);
    renderHook(() => useShortcuts());
    expect(key("j").defaultPrevented).toBe(false);
  });

  it("looks in the whole page when there is no main", () => {
    document.body.innerHTML = `<a href="/1" data-shortcut="row">1</a>`;
    renderHook(() => useShortcuts());
    expect(key("j").defaultPrevented).toBe(true);
  });
});
