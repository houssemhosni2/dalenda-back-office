import { NextRequest, NextResponse } from "next/server";
import { getAccessTokenCookie } from "@/lib/auth-cookies";

// Proxy → ideas-box FastAPI service (admin + public ideas endpoints).
// Mirrors the brain proxy: injects the Bearer token from the access-token
// cookie, preserves trailing slashes (FastAPI is slash-sensitive), and
// rewrites internal-hostname redirects to the public host.
const IDEAS_API_URL =
  process.env.IDEAS_API_URL ||
  process.env.NEXT_PUBLIC_IDEAS_API_URL ||
  "http://51.210.11.219:8006/api/v1";

// Optional dev escape hatch. The dashboard's `access_token` cookie is a JWT
// issued by the user-auth service, which the ideas-box service does NOT
// accept ("Invalid token"). Until the backend team unifies JWT secrets (or
// exposes a token-exchange endpoint), this dev token is used as a fallback.
// Remove `IDEAS_DEV_TOKEN` from `.env.local` once production auth is fixed.
const IDEAS_DEV_TOKEN = process.env.IDEAS_DEV_TOKEN;

async function proxyRequest(request: NextRequest, params: Promise<{ path: string[] }>) {
  const { path } = await params;
  const url = new URL(request.url);
  const search = url.search;
  const trailingSlash = url.pathname.endsWith("/") ? "/" : "";
  const apiPath = `/${path.join("/")}${trailingSlash}`;
  const targetUrl = `${IDEAS_API_URL}${apiPath}${search}`;

  try {
    // Prefer the dev token when set — it's known to be accepted by the
    // ideas-box service. Falls back to the dashboard auth cookie otherwise.
    const accessToken = IDEAS_DEV_TOKEN || (await getAccessTokenCookie());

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

    console.log(
      `[ideas proxy] ${request.method} ${targetUrl} (token: ${accessToken ? `${accessToken.slice(0, 12)}…` : "MISSING"})`,
    );

    // Manual redirect handling — the FastAPI service may emit Location
    // headers with an internal cluster hostname unresolvable from outside.
    let res = await fetch(targetUrl, { ...fetchOptions, redirect: "manual" });
    let hop = 0;
    while (
      (res.status === 301 || res.status === 302 || res.status === 307 || res.status === 308) &&
      hop < 3
    ) {
      const loc = res.headers.get("location");
      if (!loc) break;
      const parsed = new URL(loc, targetUrl);
      const publicBase = new URL(IDEAS_API_URL);
      const basePath = publicBase.pathname.replace(/\/$/, "");
      const locPath =
        parsed.pathname.startsWith(basePath + "/") || parsed.pathname === basePath
          ? parsed.pathname
          : `${basePath}${parsed.pathname.startsWith("/") ? parsed.pathname : `/${parsed.pathname}`}`;
      const nextUrl = `${publicBase.protocol}//${publicBase.host}${locPath}${parsed.search}`;
      console.log(`[ideas proxy]   → redirect ${res.status} to ${loc} → ${nextUrl}`);
      res = await fetch(nextUrl, { ...fetchOptions, redirect: "manual" });
      hop++;
    }

    const data = await res.text();
    console.log(`[ideas proxy] ← ${res.status} (${data.length} bytes)`);
    if (!res.ok) console.log(`[ideas proxy]   body: ${data.slice(0, 300)}`);

    // Per the HTTP spec the Response constructor forbids a body on
    // 204 / 205 / 304. FastAPI returns 204 on successful DELETE, so we
    // must hand NextResponse `null` for those statuses — otherwise the
    // node runtime throws "Invalid response status code 204".
    const isNullBodyStatus = res.status === 204 || res.status === 205 || res.status === 304;
    if (isNullBodyStatus) {
      return new NextResponse(null, { status: res.status });
    }

    return new NextResponse(
      data || JSON.stringify({ code: res.status, message: "Empty response", data: null }),
      {
        status: res.status,
        headers: { "Content-Type": res.headers.get("Content-Type") || "application/json" },
      },
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to connect to ideas backend";
    console.error(`[ideas proxy] FETCH FAILED for ${targetUrl}:`, err);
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
