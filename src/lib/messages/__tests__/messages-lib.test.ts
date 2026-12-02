import { audienceText, emptyMessage, linkOptions, messageErrors, needsProduct, parseInvestorIds, toNewMessage } from "@/lib/messages/form";

const filled = { ...emptyMessage(), title: "Factory update", body: "Your money is safe." };

describe("message form", () => {
  it("starts with everyone and no link", () => {
    expect(emptyMessage()).toEqual({ audience: "all", productId: "", investorIds: "", title: "", body: "", link: "none" });
    expect(needsProduct("product_investors")).toBe(true);
    expect(needsProduct("all")).toBe(false);
  });

  it("offers only links that fit the audience", () => {
    expect(linkOptions("all").map((o) => o.value)).toEqual(["none"]);
    expect(linkOptions("product_watchers").map((o) => o.value)).toEqual(["none", "product"]);
    expect(linkOptions("kyc_rejected").map((o) => o.value)).toEqual(["none", "kyc"]);
  });

  it("reads investor ids once each", () => {
    expect(parseInvestorIds(" inv_1, inv_2\ninv_1;inv_3 ")).toEqual(["inv_1", "inv_2", "inv_3"]);
  });

  it("checks the audience, the text and the link", () => {
    expect(messageErrors(filled)).toEqual({});
    expect(messageErrors({ ...filled, audience: "everyone" as never }).audience).toBeDefined();
    expect(messageErrors({ ...filled, audience: "product_investors" }).productId).toBeDefined();
    expect(messageErrors({ ...filled, audience: "investors" }).investorIds).toMatch(/at least one/);
    expect(messageErrors({ ...filled, audience: "investors", investorIds: "inv_1 <b>" }).investorIds).toMatch(/isn't an investor id/);
    const many = Array.from({ length: 1001 }, (_, i) => `inv_${i}`).join(",");
    expect(messageErrors({ ...filled, audience: "investors", investorIds: many }).investorIds).toMatch(/at most 1,000/);
    expect(messageErrors({ ...filled, title: "" }).title).toMatch(/Write a title/);
    expect(messageErrors({ ...filled, title: "x".repeat(61) }).title).toMatch(/under 60/);
    expect(messageErrors({ ...filled, title: "<b>Hi</b>" }).title).toMatch(/plain text/);
    expect(messageErrors({ ...filled, body: " " }).body).toMatch(/Write the message/);
    expect(messageErrors({ ...filled, body: "x".repeat(141) }).body).toMatch(/under 140/);
    expect(messageErrors({ ...filled, body: "<script>" }).body).toMatch(/plain text/);
    expect(messageErrors({ ...filled, link: "product" }).link).toBeDefined();
    expect(messageErrors({ ...filled, audience: "nope" as never, link: "none" }).link).toBeUndefined();
  });

  it("builds A111's body", () => {
    expect(toNewMessage({ ...filled, title: " Factory update " }, null)).toEqual({ audience: { type: "all" }, title: "Factory update", body: "Your money is safe.", link: { kind: "none" } });
    expect(toNewMessage({ ...filled, audience: "product_investors", productId: "prd_1", link: "product" }, "tea-blend")).toMatchObject({
      audience: { type: "product_investors", productId: "prd_1" },
      link: { kind: "product", id: "tea-blend" },
    });
    expect(toNewMessage({ ...filled, audience: "product_investors", productId: "prd_1", link: "product" }, null).link).toEqual({ kind: "none" });
    expect(toNewMessage({ ...filled, audience: "kyc_not_started", link: "kyc" }, null).link).toEqual({ kind: "kyc" });
    expect(toNewMessage({ ...filled, audience: "investors", investorIds: "inv_1,inv_2" }, null).audience).toEqual({ type: "investors", investorIds: ["inv_1", "inv_2"] });
  });

  it("says who a sent message went to", () => {
    const a = (type: never, extra = {}) => ({ type, productId: null, investorIds: [], ...extra });
    expect(audienceText(a("all" as never))).toBe("Every active investor");
    expect(audienceText(a("product_investors" as never), "Tea")).toBe("Investors in Tea");
    expect(audienceText(a("product_watchers" as never))).toBe("Watching a product");
    expect(audienceText(a("kyc_rejected" as never))).toBe("Identity check rejected");
    expect(audienceText(a("investors" as never, { investorIds: ["a"] }))).toBe("1 chosen investor");
    expect(audienceText(a("investors" as never, { investorIds: ["a", "b"] }))).toBe("2 chosen investors");
    expect(audienceText(a("investors" as never))).toBe("Chosen investors");
  });
});
