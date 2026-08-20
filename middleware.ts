import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, SESSION_MAX_AGE_SECONDS, generateSessionId } from "./lib/tracking";

// Paths that manage their own logic (API routes, the redirect tracker,
// the dashboard, Next internals) skip session assignment here.
const RESERVED_PREFIXES = ["/api", "/r/", "/dashboard", "/_next", "/favicon.ico"];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/" || RESERVED_PREFIXES.some((p) => pathname.startsWith(p))) {
    return NextResponse.next();
  }

  const existingSessionId = request.cookies.get(SESSION_COOKIE)?.value;
  const sessionId = existingSessionId ?? generateSessionId();

  // Forward the session id as a request header so the Server Component
  // rendering this same request can read it immediately, without waiting
  // for the cookie to round-trip through the browser first.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-session-id", sessionId);

  const response = NextResponse.next({ request: { headers: requestHeaders } });

  if (!existingSessionId) {
    response.cookies.set(SESSION_COOKIE, sessionId, {
      maxAge: SESSION_MAX_AGE_SECONDS,
      httpOnly: true,
      sameSite: "lax",
      path: "/"
    });
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"]
};
