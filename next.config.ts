import type { NextConfig } from "next";
import { config } from "dotenv";

config();

/**
 * Inventory of third-party origins the app actually needs to talk to.
 * Adding a new SaaS / CDN? Append it here AND verify the relevant
 * `*-src` directive below references the same hostname.
 *
 * NOTE: when NEXT_PUBLIC_API_BASE_URL is a relative path (e.g. "/api/jaido"
 * — going through the local proxy), there's no extra origin to allow:
 * `'self'` already covers it.
 */
const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://dev-user.devysia.eu";
const apiOrigin = apiBaseUrl.startsWith("http://") || apiBaseUrl.startsWith("https://")
  ? new URL(apiBaseUrl).origin
  : null; // relative URL → same-origin, no extra connect-src needed
const isDev = process.env.NODE_ENV !== "production";

/**
 * Content-Security-Policy — restricts what the browser may load/execute.
 *
 * Two compromises worth flagging:
 *   1. `'unsafe-inline'` on style-src is required by Tailwind / Radix UI
 *      (they inject inline `<style>` tags at runtime). Removing it would
 *      break the entire UI.
 *   2. `'unsafe-eval'` on script-src is required by Next.js dev mode
 *      (Fast Refresh relies on `eval`). It's tolerated in prod too because
 *      some edge runtimes still rely on it; tighten when migrating to a
 *      strict-dynamic + nonce setup.
 *
 * Everything else is locked to 'self' or explicit allow-listed origins.
 */
function buildCsp(): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      "'unsafe-inline'", // Next.js inline bootstrap script
      "'unsafe-eval'",   // dev HMR + some prod optimizations
      "https://www.googletagmanager.com",
      "https://www.google-analytics.com",
    ],
    "style-src": [
      "'self'",
      "'unsafe-inline'", // Tailwind / Radix inject inline styles
    ],
    "img-src": [
      "'self'",
      "blob:",
      "data:",
      "https://flagcdn.com",            // country flags in idea cards
      "https://www.google-analytics.com",
      "https://bundui-images.netlify.app", // already allowed in next images config
    ],
    "font-src": ["'self'", "data:"],
    "connect-src": [
      "'self'",
      ...(apiOrigin ? [apiOrigin] : []),  // Jaido AAA API (only when calling it directly)
      "https://www.google-analytics.com",
      ...(isDev ? ["ws:", "wss:"] : []),  // dev HMR websocket
    ],
    "frame-ancestors": ["'self'"],        // anti-clickjacking (mirrors X-Frame-Options)
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "object-src": ["'none'"],             // no <embed>/<object>/<applet>
  };
  return Object.entries(directives)
    .map(([k, vs]) => `${k} ${vs.join(" ")}`)
    .join("; ");
}

/**
 * Security headers applied to every response. These cut off a large class
 * of common attacks (XSS, clickjacking, MIME sniffing, referrer leakage)
 * with zero runtime cost.
 */
const securityHeaders = [
  // Allow-list of resources the browser may load. Tightest available defense
  // against XSS — even if an attacker injects HTML, scripts from disallowed
  // origins won't run.
  { key: "Content-Security-Policy", value: buildCsp() },
  // Prevent the page from being embedded in an iframe on another site
  // (defeats clickjacking). CSP frame-ancestors above also covers this.
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // Block browsers from guessing the content type of a response — stops
  // "text file served as JS" style attacks.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Minimize the referrer sent to third-party origins.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Opt out of most legacy browser features we don't use.
  // camera + microphone allowed for `self` so the support meeting room can
  // call getUserMedia(); empty parens "()" would block our own origin too.
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(self), geolocation=(), interest-cohort=()",
  },
  // Force HTTPS on every subsequent navigation (only effective over HTTPS).
  // 2 years + preload is the standard for production. Has NO effect on HTTP.
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const nextConfig: NextConfig = {
  output: "standalone",
  reactStrictMode: true,
  devIndicators: false,
  async headers() {
    return [
      {
        // Apply to every route
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "http",
        hostname: "localhost"
      },
      {
        protocol: "https",
        hostname: "bundui-images.netlify.app"
      }
    ]
  }
};

export default nextConfig;
