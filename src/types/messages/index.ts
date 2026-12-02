import type { Actor } from "@/types/audit";

/** Messages to investors (flow F16, A111): a notification of type `platform_message`. */

export type AudienceType = "all" | "product_investors" | "product_watchers" | "kyc_not_started" | "kyc_rejected" | "investors";

/** Who gets it. `productId` only for the product audiences; `investorIds` only for "investors". */
export type Audience = { type: AudienceType; productId: string | null; investorIds: string[] };

/** Where tapping the notification goes in the investor app (investor endpoint 51). `id` is the product's slug. */
export type MessageLink = { kind: "none" | "product" | "kyc"; id: string | null };

/** What is sent to A111: the audience, plain-text title and body, and the link. */
export type NewMessage = {
  audience: { type: AudienceType; productId?: string; investorIds?: string[] };
  title: string;
  body: string;
  link: { kind: MessageLink["kind"]; id?: string };
};

/** A111 with `dryRun: true`. */
export type RecipientCount = { recipientCount: number };

/** A sent message, as `GET /admin/messages` lists it. */
export type SentMessage = {
  id: string;
  audience: Audience;
  title: string;
  body: string;
  link: MessageLink;
  recipientCount: number;
  sentBy: Actor | null;
  sentAt: string;
};

/** A product an admin can pick as the audience; its slug is what a link to it uses. */
export type MessageProduct = { id: string; slug: string; name: string; companyName: string };
