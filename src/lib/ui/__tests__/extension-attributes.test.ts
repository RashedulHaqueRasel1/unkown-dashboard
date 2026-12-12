/** @jest-environment jsdom */
import { EXTENSION_ATTRIBUTES, EXTENSION_CLEANUP_MS, extensionAttributeCleanupScript } from "@/lib/ui/extension-attributes";

const run = () => new Function(extensionAttributeCleanupScript())();
/** Mutation observers report in a microtask. */
const settle = () => new Promise<void>((resolve) => queueMicrotask(resolve));

describe("extensionAttributeCleanupScript", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    jest.useFakeTimers({ doNotFake: ["queueMicrotask"] });
  });
  // Each run's observer stops on its timer, so tests don't watch each other's pages.
  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  it("strips extension marks already in the page, and keeps other attributes", () => {
    document.body.innerHTML = `<div id="a" bis_skin_checked="1" class="x"><div bis_register="y"></div></div>`;
    run();
    const outer = document.getElementById("a")!;
    expect(outer.hasAttribute("bis_skin_checked")).toBe(false);
    expect(outer.className).toBe("x");
    expect(document.querySelector("[bis_register]")).toBeNull();
  });

  it("strips marks added later, on new elements and on existing ones", async () => {
    document.body.innerHTML = `<div id="a"></div>`;
    run();
    const added = document.createElement("div");
    added.innerHTML = `<span bis_use="1"></span>`;
    added.setAttribute("bis_skin_checked", "1");
    document.body.appendChild(added);
    document.getElementById("a")!.setAttribute("bis_skin_checked", "1");
    await settle();
    for (const name of EXTENSION_ATTRIBUTES) expect(document.querySelector(`[${name}]`)).toBeNull();
  });

  it("stops watching once hydration is long over", async () => {
    run();
    jest.advanceTimersByTime(EXTENSION_CLEANUP_MS);
    document.body.innerHTML = `<div bis_skin_checked="1"></div>`;
    await settle();
    expect(document.querySelector("[bis_skin_checked]")).not.toBeNull();
  });
});
