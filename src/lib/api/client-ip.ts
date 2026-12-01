import { headers } from "next/headers";

/** The visitor's IP, so the API rate-limits per person, not per website server. */
export async function clientIp(): Promise<string | null> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
}
