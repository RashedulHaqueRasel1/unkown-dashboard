import { array, isoDateTime, map, nullable, object, oneOf, string, type Decoder } from "@/lib/api/decode";
import type { Actor, AuditEntry } from "@/types/audit";

/** Decoders for the audit log (A14, A15) and the Actor every list uses. */

/** `before` and `after` can be any JSON value. */
const anyValue: Decoder<unknown> = (input) => ({ ok: true, value: input });

export const actor: Decoder<Actor> = object({
  kind: oneOf(["admin", "company_user", "investor", "system"] as const),
  id: string,
  name: string,
  onBehalfOf: nullable(object({ kind: oneOf(["company", "investor"] as const), id: string, name: string })),
});

export const auditEntry: Decoder<AuditEntry> = object({
  id: string,
  at: isoDateTime,
  actor,
  action: string,
  // `label` can be null (a thing deleted before it had a name): show its id instead.
  entity: map(object({ type: string, id: string, label: nullable(string) }), (e) => ({ ...e, label: e.label ?? e.id })),
  companyId: nullable(string),
  changes: array(object({ field: string, before: anyValue, after: anyValue })),
  reason: nullable(string),
  ip: nullable(string),
  device: nullable(string),
  requestId: nullable(string),
});
