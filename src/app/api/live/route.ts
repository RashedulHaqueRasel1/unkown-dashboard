import { apiBaseUrl } from "@/lib/api/config";
import { readSession } from "@/lib/api/cookies";

/**
 * The staff live stream (Server-Sent Events), passed through this server so
 * the access token stays in its HttpOnly cookie: the browser opens /api/live,
 * this route opens <API>/staff/live/events with the token and pipes the
 * events back unchanged. Each event only says "this changed"; screens read
 * their figures again through their own actions.
 */
export async function GET(request: Request) {
  const base = apiBaseUrl();
  if (!base) return new Response(null, { status: 503 });
  const token = await readSession();
  if (!token) return new Response(null, { status: 401 });

  // On a reconnect the browser says which event it saw last.
  const lastEventId = request.headers.get("last-event-id");
  const upstream = await fetch(`${base}/staff/live/events`, {
    headers: {
      Accept: "text/event-stream",
      Authorization: `Bearer ${token}`,
      ...(lastEventId ? { "Last-Event-ID": lastEventId.slice(0, 128) } : {}),
    },
    signal: request.signal,
    cache: "no-store",
  }).catch(() => null);

  if (!upstream?.ok || !upstream.body || !upstream.headers.get("content-type")?.includes("text/event-stream")) {
    return new Response(null, { status: upstream?.status === 401 ? 401 : 502 });
  }
  return new Response(upstream.body, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive", "X-Accel-Buffering": "no" },
  });
}
