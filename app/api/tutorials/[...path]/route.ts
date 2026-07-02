import { NextRequest, NextResponse } from "next/server";
import { getAccessTokenCookie } from "@/lib/auth-cookies";

// Proxy → tutorials FastAPI service. Same shape as the ideas-box proxy:
// injects the Bearer token from the access-token cookie, preserves trailing
// slashes (FastAPI is slash-sensitive), and follows internal-host redirects
// while rewriting them back to the public host.
const TUTORIALS_API_URL =
  process.env.TUTORIALS_API_URL ||
  process.env.NEXT_PUBLIC_TUTORIALS_API_URL ||
  "https://dev-filemanagement.devysia.eu/api/v1";

// Dev escape hatch — the dashboard's user-auth JWT may not be accepted by the
// tutorials service yet (same problem as ideas-box). Set TUTORIALS_DEV_TOKEN
// in .env.local to override with a token obtained directly from
// POST /auth/token on the microservice.
const TUTORIALS_DEV_TOKEN = process.env.TUTORIALS_DEV_TOKEN;

async function proxyRequest(request: NextRequest, params: Promise<{ path: string[] }>) {
  const { path } = await params;
  const url = new URL(request.url);
  const search = url.search;
  const trailingSlash = url.pathname.endsWith("/") ? "/" : "";
  const apiPath = `/${path.join("/")}${trailingSlash}`;
  const targetUrl = `${TUTORIALS_API_URL}${apiPath}${search}`;

  try {
    const accessToken = TUTORIALS_DEV_TOKEN || (await getAccessTokenCookie());

    const headers = new Headers();
    const incomingContentType = request.headers.get("content-type") || "";
    const isMultipart = incomingContentType.includes("multipart/form-data");

    // For non-multipart requests, forward the original Content-Type as-is.
    // For multipart, we let undici regenerate it from the re-encoded FormData
    // below — otherwise the stored boundary header would no longer match the
    // body bytes after re-encoding.
    if (incomingContentType && !isMultipart) {
      headers.set("Content-Type", incomingContentType);
    }
    headers.set("Accept", "application/json");
    if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

    const fetchOptions: RequestInit = {
      method: request.method,
      headers,
    };

    if (request.method !== "GET" && request.method !== "HEAD") {
      if (isMultipart) {
        // Re-parse the multipart body and let undici re-encode it with a
        // fresh boundary that matches the Content-Type it will emit. Raw-byte
        // forwarding (arrayBuffer + original Content-Type) is fragile because
        // any normalization step in Next/undici can desync the boundary.
        const formData = await request.formData();
        fetchOptions.body = formData;
      } else {
        // JSON / plain text — arrayBuffer preserves bytes exactly without
        // the UTF-8 round-trip that text() does.
        fetchOptions.body = await request.arrayBuffer();
      }
    }

    console.log(
      `[tutorials proxy] ${request.method} ${targetUrl} (token: ${accessToken ? `${accessToken.slice(0, 12)}…` : "MISSING"}${isMultipart ? ", multipart re-encoded" : ""})`,
    );

    let res = await fetch(targetUrl, { ...fetchOptions, redirect: "manual" });
    let hop = 0;
    while (
      (res.status === 301 || res.status === 302 || res.status === 307 || res.status === 308) &&
      hop < 3
    ) {
      const loc = res.headers.get("location");
      if (!loc) break;
      const parsed = new URL(loc, targetUrl);
      const publicBase = new URL(TUTORIALS_API_URL);

      // Cross-host redirect (e.g. backend → MinIO presigned URL): follow the
      // location as-is. Rewriting it to the public API host would 404 because
      // MinIO doesn't share that route. Don't forward the Authorization header
      // either — presigned URLs already carry their own auth via the query.
      let nextUrl: string;
      let nextOptions: RequestInit = fetchOptions;
      if (parsed.host !== publicBase.host) {
        nextUrl = parsed.toString();
        const stripped = new Headers(headers);
        stripped.delete("Authorization");
        nextOptions = { ...fetchOptions, headers: stripped };
      } else {
        // Same-host redirect — keep auth headers and normalize the path so
        // FastAPI's internal redirects (trailing-slash, /docs, etc.) resolve
        // through the public API base.
        const basePath = publicBase.pathname.replace(/\/$/, "");
        const locPath =
          parsed.pathname.startsWith(basePath + "/") || parsed.pathname === basePath
            ? parsed.pathname
            : `${basePath}${parsed.pathname.startsWith("/") ? parsed.pathname : `/${parsed.pathname}`}`;
        nextUrl = `${publicBase.protocol}//${publicBase.host}${locPath}${parsed.search}`;
      }
      console.log(`[tutorials proxy]   → redirect ${res.status} to ${loc} → ${nextUrl}`);
      res = await fetch(nextUrl, { ...nextOptions, redirect: "manual" });
      hop++;
    }

    // Media endpoints (GET /media/{file_id}) stream binary — don't try to read
    // as text or we corrupt it. Forward the body and content-type as-is.
    const ct = res.headers.get("Content-Type") || "";
    const isBinary =
      !ct.includes("json") && !ct.includes("text") && request.method === "GET";

    if (isBinary) {
      const buf = await res.arrayBuffer();
      console.log(`[tutorials proxy] ← ${res.status} (binary ${buf.byteLength} bytes, ${ct})`);
      const isNullBodyStatus = res.status === 204 || res.status === 205 || res.status === 304;
      if (isNullBodyStatus) return new NextResponse(null, { status: res.status });
      return new NextResponse(buf, {
        status: res.status,
        headers: { "Content-Type": ct || "application/octet-stream" },
      });
    }

    const data = await res.text();
    console.log(`[tutorials proxy] ← ${res.status} (${data.length} bytes)`);
    if (!res.ok) console.log(`[tutorials proxy]   body: ${data.slice(0, 300)}`);

    const isNullBodyStatus = res.status === 204 || res.status === 205 || res.status === 304;
    if (isNullBodyStatus) {
      return new NextResponse(null, { status: res.status });
    }

    return new NextResponse(
      data || JSON.stringify({ code: res.status, message: "Empty response", data: null }),
      {
        status: res.status,
        headers: { "Content-Type": ct || "application/json" },
      },
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to connect to tutorials backend";
    console.error(`[tutorials proxy] FETCH FAILED for ${targetUrl}:`, err);
    return NextResponse.json(
      { code: 502, message, data: null },
      { status: 502 },
    );
  }
}

export async function GET(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx.params);
}
export async function POST(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx.params);
}
export async function PUT(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx.params);
}
export async function DELETE(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx.params);
}
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  return proxyRequest(req, ctx.params);
}
