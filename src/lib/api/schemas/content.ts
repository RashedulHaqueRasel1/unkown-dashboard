import { boolean, isoDateTime, nullable, object, string, withDefault, type Decoder } from "@/lib/api/decode";
import { actor } from "@/lib/api/schemas/audit";
import type { ProductUpdate, Question } from "@/types/content";

/** Decoders for updates and questions (docs/admin/backend-docs/04-sales-content.md, A63 to A66). */

export const productUpdate: Decoder<ProductUpdate> = object({
  id: string,
  title: string,
  body: string,
  postedAt: isoDateTime,
  editedAt: nullable(isoDateTime),
  hidden: withDefault(boolean, false),
  author: actor,
});

export const question: Decoder<Question> = object({
  id: string,
  productId: string,
  productName: withDefault(nullable(string), null),
  body: string,
  askedBy: string,
  askedAt: isoDateTime,
  answer: nullable(
    object({
      body: string,
      answeredAt: isoDateTime,
      editedAt: withDefault(nullable(isoDateTime), null),
      by: withDefault(nullable(actor), null),
      hidden: withDefault(boolean, false),
    }),
  ),
  hidden: withDefault(boolean, false),
});
