import type { Audience, AudienceType, MessageLink, NewMessage } from "@/types/messages";

/**
 * Messages to investors (flow F16, A111). The investor app's notification
 * rules apply: a title up to 60 characters, a body up to 140, plain text.
 * Pure checks, safe in the browser; the action checks again.
 */

export const TITLE_MAX = 60;
export const BODY_MAX = 140;
export const INVESTORS_MAX = 1000;

export const AUDIENCES: { value: AudienceType; label: string; needsProduct?: boolean }[] = [
  { value: "all", label: "Every active investor" },
  { value: "product_investors", label: "Investors in a product", needsProduct: true },
  { value: "product_watchers", label: "Investors watching a product", needsProduct: true },
  { value: "kyc_not_started", label: "Identity check not started" },
  { value: "kyc_rejected", label: "Identity check rejected" },
  { value: "investors", label: "Chosen investors" },
];

const isAudience = (v: unknown): v is AudienceType => AUDIENCES.some((a) => a.value === v);
export const needsProduct = (type: AudienceType) => AUDIENCES.find((a) => a.value === type)?.needsProduct === true;
const isKycAudience = (type: AudienceType) => type === "kyc_not_started" || type === "kyc_rejected";

export type MessageInput = {
  audience: AudienceType;
  productId: string;
  /** Investor ids, separated by commas, spaces or new lines. */
  investorIds: string;
  title: string;
  body: string;
  link: MessageLink["kind"];
};

export const emptyMessage = (): MessageInput => ({ audience: "all", productId: "", investorIds: "", title: "", body: "", link: "none" });

/** Where tapping it may go for this audience: the product, or the identity check. */
export function linkOptions(type: AudienceType): { value: MessageLink["kind"]; label: string }[] {
  return [
    { value: "none", label: "Nowhere: the notification only" },
    ...(needsProduct(type) ? [{ value: "product" as const, label: "The product" }] : []),
    ...(isKycAudience(type) ? [{ value: "kyc" as const, label: "Their identity check" }] : []),
  ];
}

/** The ids typed, once each. */
export const parseInvestorIds = (text: string) => [...new Set(text.split(/[\s,;]+/).filter(Boolean))];

const ID = /^[A-Za-z0-9_-]{1,100}$/;
const hasMarkup = (text: string) => /<[a-z/!]/i.test(text);

export function messageErrors(input: MessageInput): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!isAudience(input.audience)) errors.audience = "Choose who gets it.";
  if (needsProduct(input.audience) && !input.productId) errors.productId = "Choose the product.";
  if (input.audience === "investors") {
    const ids = parseInvestorIds(input.investorIds);
    if (!ids.length) errors.investorIds = "Paste at least one investor id, like inv_u_1.";
    else if (ids.length > INVESTORS_MAX) errors.investorIds = `Send to at most ${INVESTORS_MAX.toLocaleString("en-US")} investors at once.`;
    else if (!ids.every((id) => ID.test(id))) errors.investorIds = "One of these isn't an investor id. Ids look like inv_u_1.";
  }
  const title = input.title.trim();
  if (!title) errors.title = "Write a title.";
  else if (title.length > TITLE_MAX) errors.title = `Keep the title under ${TITLE_MAX} characters.`;
  else if (/[\r\n]/.test(title) || hasMarkup(title)) errors.title = "Use plain text on one line.";
  const body = input.body.trim();
  if (!body) errors.body = "Write the message.";
  else if (body.length > BODY_MAX) errors.body = `Keep the message under ${BODY_MAX} characters.`;
  else if (hasMarkup(body)) errors.body = "Use plain text, without code or links.";
  if (!linkOptions(isAudience(input.audience) ? input.audience : "all").some((o) => o.value === input.link)) errors.link = "Choose where it opens.";
  return errors;
}

/** A111's body. `productSlug` is the chosen product's, for a link to it. */
export function toNewMessage(input: MessageInput, productSlug: string | null): NewMessage {
  const audience: NewMessage["audience"] = { type: input.audience };
  if (needsProduct(input.audience)) audience.productId = input.productId;
  if (input.audience === "investors") audience.investorIds = parseInvestorIds(input.investorIds);
  const link: NewMessage["link"] = input.link === "product" && productSlug ? { kind: "product", id: productSlug } : input.link === "kyc" ? { kind: "kyc" } : { kind: "none" };
  return { audience, title: input.title.trim(), body: input.body.trim(), link };
}

/** Who a sent message went to, in a few words. `productName` when the screen knows it. */
export function audienceText(audience: Audience, productName?: string | null): string {
  const product = productName ?? "a product";
  switch (audience.type) {
    case "product_investors":
      return `Investors in ${product}`;
    case "product_watchers":
      return `Watching ${product}`;
    case "investors":
      return audience.investorIds.length ? `${audience.investorIds.length} chosen investor${audience.investorIds.length === 1 ? "" : "s"}` : "Chosen investors";
    default:
      return AUDIENCES.find((a) => a.value === audience.type)!.label;
  }
}
