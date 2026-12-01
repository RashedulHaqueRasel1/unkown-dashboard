import { headers } from "next/headers";
import { portalFromHost } from "@/lib/auth/portal";
import type { Portal } from "@/types/auth";

/** The portal for this request, from the address the visitor typed. Server-only. */
export async function currentPortal(): Promise<Portal> {
  const h = await headers();
  return portalFromHost(h.get("x-forwarded-host") ?? h.get("host"));
}
