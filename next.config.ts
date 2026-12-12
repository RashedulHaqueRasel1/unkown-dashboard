import type { NextConfig } from "next";

/**
 * Sent with every answer (plan section 8, "Security"). The console moves money,
 * so no other site may frame it (clickjacking), no file is read as another
 * type, addresses (investor ids, invite links) never leave in a Referer, and
 * search engines skip it. HTTPS is pinned only where it is served over HTTPS.
 */
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
  ...(process.env.NODE_ENV === "production" ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }] : []),
];

const nextConfig: NextConfig = {
  experimental: {
    agentFeedback: true,
    // Dev only. The separate debug channel crashes React's stream reader in
    // 16.4 ("Cannot read properties of null (reading 'enqueueModel')") when a
    // request id's debug data is read twice. Off, debug info rides in the RSC
    // stream as before. Try turning it back on after upgrading Next.js.
    reactDebugChannel: false,
  },
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
