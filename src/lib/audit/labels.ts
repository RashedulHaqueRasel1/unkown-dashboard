import type { Actor, AuditChange, AuditEntry } from "@/types/audit";

/** How an audit entry reads on screen (flow F17). */

const KIND: Record<Actor["kind"], string> = { admin: "admin", company_user: "company", investor: "investor", system: "system" };

/** "Arif (admin)", or "System". */
export const actorName = (actor: Actor) => (actor.kind === "system" ? "System" : `${actor.name} (${KIND[actor.kind]})`);

/** "for Dhaka Tea Co" while an admin acted as a company or an investor; null otherwise. */
export const actingFor = (actor: Actor) => (actor.onBehalfOf ? `for ${actor.onBehalfOf.name}` : null);

const MAX_VALUE = 80;

/** A before or after value in a few words: any JSON value, shortened. */
export function auditValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.length > MAX_VALUE ? `${text.slice(0, MAX_VALUE - 1)}…` : text;
}

/** "campaign.status: live → paused". */
export const changeText = (c: AuditChange) => `${c.field}: ${auditValue(c.before)} → ${auditValue(c.after)}`;

/** "203.0.113.7 · Chrome on Windows", or null when neither is kept (admin entries on a company's log). */
export const whereFrom = (e: Pick<AuditEntry, "ip" | "device">) => [e.ip, e.device].filter(Boolean).join(" · ") || null;

/**
 * Where the thing an entry is about can be opened, or null. An admin opens a
 * product as its company (`?company=`); a company only its own products.
 */
export function entityHref(e: Pick<AuditEntry, "entity" | "companyId">, portal: "admin" | "company"): string | null {
  const id = encodeURIComponent(e.entity.id);
  if (portal === "company") return e.entity.type === "product" ? `/products/${id}` : null;
  switch (e.entity.type) {
    case "product":
      return e.companyId ? `/products/${id}?company=${encodeURIComponent(e.companyId)}` : null;
    case "company":
      return `/companies/${id}`;
    case "application":
      return `/applications/${id}`;
    case "investor":
      return `/investors/${id}`;
    case "InvestorTeam":
      return `/investor-teams/${id}`;
    case "investment":
      return `/investments/${id}`;
    case "deposit":
      return `/deposits/${id}`;
    case "withdrawal":
      return `/withdrawals/${id}`;
    default:
      return null;
  }
}
