import {
  array,
  boolean,
  describe as describeValue,
  either,
  formatFailure,
  integer,
  isoDateTime,
  map,
  nullable,
  number,
  object,
  oneOf,
  string,
  withDefault,
  type Decoder,
} from "@/lib/api/decode";

describe("primitives", () => {
  const cases: Array<[string, Decoder<unknown>, unknown, boolean]> = [
    ["string", string, "a", true],
    ["string", string, 1, false],
    ["number", number, 1.5, true],
    ["number", number, Number.NaN, false],
    ["number", number, "1", false],
    ["integer", integer, 42, true],
    ["integer", integer, 4.2, false],
    ["boolean", boolean, false, true],
    ["boolean", boolean, "false", false],
    ["isoDateTime", isoDateTime, "2026-12-01T09:00:00Z", true],
    ["isoDateTime", isoDateTime, "next tuesday", false],
    ["isoDateTime", isoDateTime, 1, false],
  ];

  it.each(cases)("%s given %p accepts it: %p", (_, decoder, input, accepted) => {
    expect(decoder(input).ok).toBe(accepted);
  });

  it("reports the path, what it wanted and what it got", () => {
    expect(integer("12", "$.amountCents")).toEqual({
      ok: false,
      path: "$.amountCents",
      expected: "integer",
      received: "string",
    });
  });
});

describe("describe", () => {
  it.each([
    [null, "null"],
    [undefined, "missing"],
    [[], "array"],
    [Number.POSITIVE_INFINITY, "Infinity"],
    [{}, "object"],
  ])("names %p as %p", (value, name) => {
    expect(describeValue(value)).toBe(name);
  });
});

describe("oneOf", () => {
  const status = oneOf(["active", "closed"]);
  const withFallback = oneOf(["active", "closed"], "closed");

  it("accepts a listed value", () => {
    expect(status("active")).toEqual({ ok: true, value: "active" });
  });

  it("rejects an unknown value without a fallback, listing the allowed ones", () => {
    expect(status("paused")).toMatchObject({ ok: false, expected: 'one of "active", "closed"' });
  });

  it("maps an unknown string to the fallback", () => {
    expect(withFallback("paused")).toEqual({ ok: true, value: "closed" });
  });

  it("still rejects a non-string even with a fallback", () => {
    expect(withFallback(3).ok).toBe(false);
  });
});

describe("nullable and withDefault", () => {
  it("nullable accepts null but not a missing field", () => {
    expect(nullable(string)(null)).toEqual({ ok: true, value: null });
    expect(nullable(string)("x")).toEqual({ ok: true, value: "x" });
    expect(nullable(string)(undefined).ok).toBe(false);
  });

  it("withDefault fills a missing or null field, and checks a present one", () => {
    expect(withDefault(string, "")(undefined)).toEqual({ ok: true, value: "" });
    expect(withDefault(string, "")(null)).toEqual({ ok: true, value: "" });
    expect(withDefault(string, "")("x")).toEqual({ ok: true, value: "x" });
    expect(withDefault(string, "")(1).ok).toBe(false);
  });
});

describe("object", () => {
  const point = object({ x: integer, y: integer });

  it("keeps listed fields and drops unknown ones", () => {
    expect(point({ x: 1, y: 2, z: 3 })).toEqual({ ok: true, value: { x: 1, y: 2 } });
  });

  it("fails on a missing field with its path", () => {
    expect(point({ x: 1 })).toMatchObject({ ok: false, path: "$.y", received: "missing" });
  });

  it.each([[null], [[1, 2]], ["x"]])("fails on %p", (input) => {
    expect(point(input)).toMatchObject({ ok: false, path: "$", expected: "object" });
  });

  it("builds nested paths", () => {
    const wrap = object({ wallet: object({ availableCents: integer }) });
    expect(wrap({ wallet: { availableCents: "10" } })).toMatchObject({ path: "$.wallet.availableCents" });
  });
});

describe("array", () => {
  it("decodes every item", () => {
    expect(array(integer)([1, 2])).toEqual({ ok: true, value: [1, 2] });
  });

  it("fails on the first bad item, with its index", () => {
    expect(array(integer)([1, "2"])).toMatchObject({ ok: false, path: "$[1]" });
  });

  it("drops bad items when asked to", () => {
    expect(array(integer, { skipInvalid: true })([1, "2", 3])).toEqual({ ok: true, value: [1, 3] });
  });

  it("fails on a non-array", () => {
    expect(array(integer)({})).toMatchObject({ ok: false, expected: "array" });
  });
});

describe("either and map", () => {
  const user = object({ id: string });
  const unwrapped = either(
    map(object({ user }), (body) => body.user),
    user,
  );

  it("takes the first shape that fits", () => {
    expect(unwrapped({ user: { id: "a" } })).toEqual({ ok: true, value: { id: "a" } });
    expect(unwrapped({ id: "b" })).toEqual({ ok: true, value: { id: "b" } });
  });

  it("reports the first decoder's failure when both fail at the same depth", () => {
    expect(unwrapped({ nope: true })).toMatchObject({ ok: false, path: "$.user" });
  });

  it("reports the deeper failure when one shape got further", () => {
    expect(unwrapped({ user: { id: 1 } })).toMatchObject({ ok: false, path: "$.user.id" });
    const deeper = either(object({ a: object({ b: string }) }), object({ a: object({ b: object({ c: string }) }) }));
    expect(deeper({ a: { b: { c: 1 } } })).toMatchObject({ ok: false, path: "$.a.b.c" });
  });
});

describe("formatFailure", () => {
  it("makes one log line", () => {
    expect(formatFailure({ ok: false, path: "$.a", expected: "integer", received: "string" })).toBe(
      "$.a: expected integer, got string",
    );
  });
});
