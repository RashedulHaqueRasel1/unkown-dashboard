import { newUuid } from "@/lib/utils/uuid";

const V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe("newUuid", () => {
  it("uses randomUUID when there is one", () => {
    expect(newUuid({ getRandomValues: jest.fn(), randomUUID: () => "11111111-2222-4333-8444-555555555555" })).toBe(
      "11111111-2222-4333-8444-555555555555",
    );
  });

  it("builds a version 4 UUID from random bytes otherwise", () => {
    const getRandomValues = <T extends ArrayBufferView | null>(array: T) => {
      (array as unknown as Uint8Array).fill(0xff);
      return array;
    };
    expect(newUuid({ getRandomValues })).toBe("ffffffff-ffff-4fff-bfff-ffffffffffff");
  });

  it("gives a different valid UUID each time with the platform's crypto", () => {
    const a = newUuid();
    expect(a).toMatch(V4);
    expect(newUuid()).not.toBe(a);
  });
});
