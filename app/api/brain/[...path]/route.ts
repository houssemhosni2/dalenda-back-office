import { NextRequest, NextResponse } from "next/server";
import { getAccessTokenCookie } from "@/lib/auth-cookies";

const BRAIN_API_URL = process.env.BRAIN_API_URL || process.env.NEXT_PUBLIC_BRAIN_API_URL || "http://51.210.11.219:8000/api/v1";

async function proxyRequest(request: NextRequest, params: Promise<{ path: string[] }>) {
  const { path } = await params;
  const url = new URL(request.url);
  const search = url.search;
  // Preserve trailing slash from the original request — FastAPI routes are slash-sensitive,
  // and the brain backend issues redirects with an internal hostname (aoe-brain) that
  // resolves only inside the cluster, causing ENOTFOUND when fetch follows them.
  const trailingSlash = url.pathname.endsWith("/") ? "/" : "";
  const apiPath = `/${path.join("/")}${trailingSlash}`;
  const targetUrl = `${BRAIN_API_URL}${apiPath}${search}`;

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
      fetchOptions.body = await request.text();
    }

    console.log(`[brain proxy] ${request.method} ${targetUrl} (token: ${accessToken ? `${accessToken.slice(0, 12)}…` : "MISSING"})`);

    // Don't auto-follow redirects: the brain backend leaks its internal hostname
    // (aoe-brain, http) in the Location header, which is unresolvable from outside
    // the cluster. Catch redirects, rebuild against the public host, and retry.
    let res = await fetch(targetUrl, { ...fetchOptions, redirect: "manual" });
    let hop = 0;
    while ((res.status === 301 || res.status === 302 || res.status === 307 || res.status === 308) && hop < 3) {
      const loc = res.headers.get("location");
      if (!loc) break;
      // Parse the Location, then keep only its path + query and reattach to BRAIN_API_URL.
      const parsed = new URL(loc, targetUrl);
      const publicBase = new URL(BRAIN_API_URL);
      // BRAIN_API_URL itself may contain a path prefix (e.g. /api/v1).
      // If parsed.pathname already starts with that prefix, don't double it.
      const basePath = publicBase.pathname.replace(/\/$/, "");
      const locPath = parsed.pathname.startsWith(basePath + "/") || parsed.pathname === basePath
        ? parsed.pathname
        : `${basePath}${parsed.pathname.startsWith("/") ? parsed.pathname : `/${parsed.pathname}`}`;
      const nextUrl = `${publicBase.protocol}//${publicBase.host}${locPath}${parsed.search}`;
      console.log(`[brain proxy]   → redirect ${res.status} to ${loc} → ${nextUrl}`);
      res = await fetch(nextUrl, { ...fetchOptions, redirect: "manual" });
      hop++;
    }
    const data = await res.text();

    console.log(`[brain proxy] ← ${res.status} (${data.length} bytes)`);
    if (!res.ok) console.log(`[brain proxy]   body: ${data.slice(0, 300)}`);

    return new NextResponse(data || JSON.stringify({ code: res.status, message: "Empty response", data: null }), {
      status: res.status,
      headers: { "Content-Type": res.headers.get("Content-Type") || "application/json" },
    });
  } catch (err: any) {
    console.error(`[brain proxy] FETCH FAILED for ${targetUrl}:`, err);
    return NextResponse.json(
      { code: 502, message: err.message || "Failed to connect to brain backend", data: null },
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
