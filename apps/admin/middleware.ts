import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const SESSION_COOKIE_NAME = "foundation.admin.session";

// Public routes that don't require authentication
const PUBLIC_ROUTES = ["/login"];

// Routes that require authentication
const PROTECTED_ROUTES = ["/dashboard", "/catalog", "/history", "/admin", "/users", "/partners", "/rewards", "/transactions", "/redemptions"];

export function middleware(request: NextRequest) {
  const sessionCookie = request.cookies.get(SESSION_COOKIE_NAME);
  const { pathname } = request.nextUrl;

  // Check if route is public
  const isPublicRoute = PUBLIC_ROUTES.some((route) => pathname.startsWith(route));

  // Check if route is protected
  const isProtectedRoute = PROTECTED_ROUTES.some((route) => pathname.startsWith(route));

  // If no session and trying to access protected route, redirect to login
  if (!sessionCookie && isProtectedRoute) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // If has session and trying to access public route, redirect to appropriate page
  if (sessionCookie && isPublicRoute) {
    const redirect = request.nextUrl.searchParams.get("redirect");

    // Only redirect to the redirect param if it's not a public route
    if (redirect && !PUBLIC_ROUTES.some((route) => redirect.startsWith(route))) {
      return NextResponse.redirect(new URL(redirect, request.url));
    }

    // Default to dashboard
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // ARCHITECTURAL NOTE: Token expiry validation in middleware
  // =========================================================
  // We cannot decrypt iron-session cookies in middleware because:
  // 1. iron-session.unsealData() is async, middleware must be sync-ish
  // 2. Edge runtime limitations prevent full crypto operations
  //
  // SECURITY APPROACH:
  // - Middleware: Only checks cookie presence for routing decisions
  // - Server Components/API Routes: Full session validation including token expiry
  // - If access token expired: API routes return 401, triggering client-side refresh
  // - If refresh token expired: getSessionFromCookies() clears cookie, user redirected
  //
  // This is a documented trade-off for Next.js middleware performance.
  // Token validation happens at the first server-side data fetch, not at route level.

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next|api|static|.*\\.[^/]+$).*)"]
};
