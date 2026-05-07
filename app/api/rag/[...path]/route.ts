import { NextRequest, NextResponse } from "next/server";
import { getAccessTokenCookie } from "@/lib/auth-cookies";

const RAG_API_URL = process.env.RAG_API_URL || process.env.NEXT_PUBLIC_RAG_API_URL || "https://rag.devysia.eu/api/v1";

async function proxyRequest(request: NextRequest, params: Promise<{ path: string[] }>) {
  const { path } = await params;
  const url = new URL(request.url);
  const search = url.search;
  // Preserve trailing slash — FastAPI routes are slash-sensitive (422/404 without it).
  // Requires `skipTrailingSlashRedirect: true` in next.config.ts so Next doesn't strip
  // the slash before this handler runs.
  const trailingSlash = url.pathname.endsWith("/") ? "/" : "";
  const apiPath = `/${path.join("/")}${trailingSlash}`;
  const targetUrl = `${RAG_API_URL}${apiPath}${search}`;

  try {
    const accessToken = await getAccessTokenCookie();

    const headers = new Headers();
    const contentType = request.headers.get("content-type");
    if (contentType) headers.set("Content-Type", contentType);
    headers.set("Accept", "application/json");
    if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

    const fetchOptions: RequestInit = {
      method: request.method,
      headers,
    };

    if (request.method !== "GET" && request.method !== "HEAD") {
      // Use arrayBuffer (not text) so binary multipart payloads (audio/image
      // uploads) survive the proxy hop. text() runs a UTF-8 decode and corrupts
      // any non-UTF-8 byte sequences.
      fetchOptions.body = await request.arrayBuffer();
    }

    console.log(`[rag-proxy] ${request.method} ${targetUrl} (token: ${accessToken ? `${accessToken.slice(0, 12)}…` : "MISSING"})`);

    // Don't auto-follow redirects: backends behind a cluster-internal hostname leak
    // unresolvable URLs in the Location header. Catch redirects, rebuild against the
    // public host (RAG_API_URL), and retry.
    let res = await fetch(targetUrl, { ...fetchOptions, redirect: "manual" });
    let hop = 0;
    while ((res.status === 301 || res.status === 302 || res.status === 307 || res.status === 308) && hop < 3) {
      const loc = res.headers.get("location");
      if (!loc) break;
      const parsed = new URL(loc, targetUrl);
      const publicBase = new URL(RAG_API_URL);
      const basePath = publicBase.pathname.replace(/\/$/, "");
      const locPath = parsed.pathname.startsWith(basePath + "/") || parsed.pathname === basePath
        ? parsed.pathname
        : `${basePath}${parsed.pathname.startsWith("/") ? parsed.pathname : `/${parsed.pathname}`}`;
      const nextUrl = `${publicBase.protocol}//${publicBase.host}${locPath}${parsed.search}`;
      console.log(`[rag-proxy]   → redirect ${res.status} to ${loc} → ${nextUrl}`);
      res = await fetch(nextUrl, { ...fetchOptions, redirect: "manual" });
      hop++;
    }
    const data = await res.text();

    console.log(`[rag-proxy] ← ${res.status} (${data.length} bytes)`);
    if (!res.ok) console.log(`[rag-proxy]   body: ${data.slice(0, 300)}`);

    return new NextResponse(data || JSON.stringify({ code: res.status, message: "Empty response", data: null }), {
      status: res.status,
      headers: { "Content-Type": res.headers.get("Content-Type") || "application/json" },
    });
  } catch (err: any) {
    console.error(`[rag-proxy] FETCH FAILED for ${targetUrl}:`, err);
    return NextResponse.json(
      { code: 502, message: err.message || "Failed to connect to RAG backend", data: null },
      { status: 502 }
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
