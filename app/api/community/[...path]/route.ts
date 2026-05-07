import { NextRequest, NextResponse } from "next/server";

/**
 * Server-side proxy that forwards `/api/community/<anything>` to the
 * Community Microservice (posts, reports, trends, banned-words, etc.).
 *
 * Mirrors the pattern of `app/api/jaido/[...path]/route.ts` — the only
 * differences are the upstream env var and the proxy mount path. Same
 * reasons:
 *
 *   1. CORS — bare-IP / self-signed-cert dev backends usually don't
 *      whitelist localhost:3000. Server-to-server fetch is exempt.
 *   2. The browser doesn't trust dev TLS certs; Node's fetch can be
 *      configured tolerantly here if a future env requires it.
 *
 * The Bearer token from the AAA login is reused as-is — the community
 * service is expected to validate the same JWT. If a future deployment
 * splits the auth, swap `headers` to fetch a per-service token here.
 */

const UPSTREAM =
  process.env.COMMUNITY_API_BASE_URL_UPSTREAM ??
  process.env.NEXT_PUBLIC_COMMUNITY_API_BASE ??
  "http://51.210.11.219:9005/v1";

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

  const headers = new Headers();
  req.headers.forEach((value, key) => {
    if (!HOP_BY_HOP.has(key.toLowerCase())) headers.set(key, value);
  });

  const method = req.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD";

  try {
    const upstreamRes = await fetch(upstreamUrl, {
      method,
      headers,
      body: hasBody ? await req.text() : undefined,
      redirect: "manual",
    });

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
        message: "Community service unreachable",
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 502 },
    );
  }
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE, forward as OPTIONS, forward as HEAD };
