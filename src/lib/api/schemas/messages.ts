import { array, integer, isoDateTime, nullable, object, oneOf, string, withDefault, type Decoder } from "@/lib/api/decode";
import { actor } from "@/lib/api/schemas/audit";
import type { Audience, MessageLink, RecipientCount, SentMessage } from "@/types/messages";

/** Decoders for messages to investors (A111). */

/** An audience this screen doesn't know yet still lists, as "all" would mislead: it reads as a list of investors. */
const audience: Decoder<Audience> = object({
  type: oneOf(["all", "product_investors", "product_watchers", "kyc_not_started", "kyc_rejected", "investors"] as const, "investors"),
  productId: withDefault(nullable(string), null),
  investorIds: withDefault(array(string), []),
});

const messageLink: Decoder<MessageLink> = object({
  kind: oneOf(["none", "product", "kyc"] as const, "none"),
  id: withDefault(nullable(string), null),
});

export const sentMessage: Decoder<SentMessage> = object({
  id: string,
  audience,
  title: string,
  body: string,
  link: withDefault(messageLink, { kind: "none", id: null }),
  recipientCount: integer,
  sentBy: withDefault(nullable(actor), null),
  sentAt: isoDateTime,
});

/** A111 with `dryRun: true`. */
export const recipientCount: Decoder<RecipientCount> = object({ recipientCount: integer });
