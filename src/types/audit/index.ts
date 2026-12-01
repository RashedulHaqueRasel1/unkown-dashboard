/**
 * Who did what, for the audit log and every Activity tab
 * (docs/admin/backend-docs/00-rules.md "Actor", 01-auth-roles-audit.md "AuditEntry").
 */

export type ActorKind = "admin" | "company_user" | "investor" | "system";

export type Actor = {
  kind: ActorKind;
  id: string;
  name: string;
  /** Set when an admin acts as a company or an investor. */
  onBehalfOf: { kind: "company" | "investor"; id: string; name: string } | null;
};

export type AuditChange = { field: string; before: unknown; after: unknown };

export type AuditEntry = {
  id: string;
  at: string;
  actor: Actor;
  /** `<area>.<verb>`, lower case, e.g. "campaign.pause". */
  action: string;
  entity: { type: string; id: string; label: string };
  companyId: string | null;
  changes: AuditChange[];
  reason: string | null;
  /** Null on a company's view of entries made by admins. */
  ip: string | null;
  device: string | null;
  requestId: string | null;
};
