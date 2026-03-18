import { NextRequest, NextResponse } from "next/server";

const locales = ["fr", "en"];
const defaultLocale = "fr";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip static files, API routes, _next
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // Check if pathname already has a locale prefix
  const pathnameLocale = locales.find(
    (locale) => pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`
  );

  if (pathnameLocale) {
    // Strip locale prefix and rewrite to the real route
    let strippedPath = pathname.replace(`/${pathnameLocale}`, "") || "/";

    // Redirect bare /dashboard to /dashboard/default (was in old proxy)
    if (strippedPath === "/dashboard" || strippedPath === "/") {
      strippedPath = "/dashboard/default";
    }

    const response = NextResponse.rewrite(
      new URL(strippedPath, request.url)
    );
    response.cookies.set("NEXT_LOCALE", pathnameLocale, { path: "/" });
    return response;
  }

  // No locale prefix → redirect to saved locale or default
  const savedLocale = request.cookies.get("NEXT_LOCALE")?.value;
  const locale = locales.includes(savedLocale || "") ? savedLocale! : defaultLocale;

  // Redirect bare / or /dashboard to locale + /dashboard/default
  let targetPath = pathname;
  if (pathname === "/" || pathname === "/dashboard") {
    targetPath = "/dashboard/default";
  }

  return NextResponse.redirect(
    new URL(`/${locale}${targetPath}`, request.url)
  );
}

export const config = {
  matcher: ["/((?!_next|api|favicon\\.ico).*)"],
};
