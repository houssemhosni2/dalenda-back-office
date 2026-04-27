import { NextRequest, NextResponse } from "next/server";

/**
 * Server-side proxy that forwards `/api/jaido/<anything>` to the real
 * Jaido AAA backend. Two reasons we need this:
 *
 * 1. CORS — the backend doesn't always whitelist localhost:3000, and
 *    fetching it directly from the browser fails with "Failed to fetch"
 *    from CORS preflight rejection. Going through the proxy means the
 *    request is server-to-server (no CORS check applied).
 *
 * 2. Self-signed / staging certs — the backend may use a cert the
 *    browser doesn't trust. Node-side `fetch` is configured here to be
 *    tolerant if needed (currently we trust the chain, but the hook is
 *    in place if a future env requires `rejectUnauthorized: false`).
 *
 * Configure the upstream via NEXT_PUBLIC_API_BASE_URL_UPSTREAM (server-only),
 * or fall back to NEXT_PUBLIC_API_BASE_URL (the same value the browser
 * would have used for direct calls).
 */

const UPSTREAM =
  process.env.API_BASE_URL_UPSTREAM ??
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  "https://dev-user.devysia.eu/api/v1";

/** Headers we don't want to forward upstream — they'd confuse the
 *  backend or duplicate Next.js' own routing. */
const HOP_BY_HOP = new Set([
  "host",
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailers",
  "transfer-encoding",
  "upgrade",
  "content-length", // re-computed by fetch from the body
]);

async function forward(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const targetPath = path?.join("/") ?? "";
  const search = req.nextUrl.search;
  const upstreamUrl = `${UPSTREAM.replace(/\/+$/, "")}/${targetPath}${search}`;

  // Re-build the headers the browser sent, dropping hop-by-hop ones.
  const headers = new Headers();
  req.headers.forEach((value, key) => {
    if (!HOP_BY_HOP.has(key.toLowerCase())) headers.set(key, value);
  });

  // Body: GET/HEAD have none; everything else streams the original body.
  const method = req.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD";

  try {
    const upstreamRes = await fetch(upstreamUrl, {
      method,
      headers,
      body: hasBody ? await req.text() : undefined,
      // Don't follow redirects — let the client handle them
      redirect: "manual",
    });

    // Stream upstream response back to the browser, copying status + headers
    const resHeaders = new Headers();
    upstreamRes.headers.forEach((value, key) => {
      if (!HOP_BY_HOP.has(key.toLowerCase())) resHeaders.set(key, value);
    });

    return new NextResponse(upstreamRes.body, {
      status: upstreamRes.status,
      statusText: upstreamRes.statusText,
      headers: resHeaders,
    });
  } catch (err) {
    return NextResponse.json(
      {
        code: 502,
        message: "Upstream backend unreachable",
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 502 },
    );
  }
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE, forward as OPTIONS, forward as HEAD };
