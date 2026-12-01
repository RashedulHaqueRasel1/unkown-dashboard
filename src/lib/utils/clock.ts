import { connection } from "next/server";

/**
 * The time of this request, for "waiting 3 days" on server-rendered lists.
 * Waiting for the request first keeps the page out of prerendering, where a
 * clock reading would be frozen into the HTML.
 */
export async function requestTime(): Promise<number> {
  await connection();
  return Date.now();
}
