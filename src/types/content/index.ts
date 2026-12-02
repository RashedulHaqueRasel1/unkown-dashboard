import type { Actor } from "@/types/audit";

/** Product updates and investors' questions (docs/admin/backend-docs/04-sales-content.md, flow F9). */

/** A63. Plain text, published at once. */
export type ProductUpdate = {
  id: string;
  title: string;
  body: string;
  postedAt: string;
  editedAt: string | null;
  /** Hidden by an admin (A66): gone from the investor app, kept here. */
  hidden: boolean;
  author: Actor;
};

export type Answer = { body: string; answeredAt: string; editedAt: string | null; by: Actor | null; hidden: boolean };

/** A64. The investor's question, on one of the company's products. */
export type Question = {
  id: string;
  productId: string;
  /** Sent by some versions of A64; the list falls back to the product id without it. */
  productName: string | null;
  body: string;
  /** First name and initial, never a full name. */
  askedBy: string;
  askedAt: string;
  answer: Answer | null;
  hidden: boolean;
};

/** What A66 hides: an update, a question, or a question's answer. */
export type ContentKind = "update" | "question" | "answer";
