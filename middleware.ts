/**
 * Next.js Middleware
 *
 * Protects routes requiring authentication:
 * - /dashboard/* - Requires authentication
 * - /admin/* - Requires authentication (admin role checked server-side in layout)
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Routes that require authentication
const protectedPaths = ["/dashboard", "/admin"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check if the path requires authentication
  const isProtected = protectedPaths.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  // Check for session cookie (fast path - cookie existence check)
  // Better Auth uses cookies for session management
  const sessionCookie = request.cookies.get("better-auth.session_token");

  if (!sessionCookie) {
    // No session cookie - redirect to login
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // For /admin routes, the admin role check is performed server-side
  // in the admin layout using fetchQuery with the auth token.
  // This middleware only ensures the user is authenticated.

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Match all paths except static files and API routes
    "/((?!_next/static|_next/image|favicon.ico|api/).*)",
  ],
};
