import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { code, client_id, client_secret, redirect_uri } = await req.json();

    if (!code || !client_id || !client_secret || !redirect_uri) {
      return NextResponse.json(
        { error: "Missing parameters: code, client_id, client_secret, redirect_uri are required" },
        { status: 400 }
      );
    }

    const body = new URLSearchParams({
      code,
      client_id,
      client_secret,
      redirect_uri,
      grant_type: "authorization_code",
    });

    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });

    const data = await res.json();

    if (!res.ok) {
      return NextResponse.json(
        { error: data.error_description || data.error || "Token exchange failed" },
        { status: res.status }
      );
    }

    return NextResponse.json({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_in: data.expires_in,
      scope: data.scope,
      token_type: data.token_type,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Unexpected error during token exchange" },
      { status: 500 }
    );
  }
}
