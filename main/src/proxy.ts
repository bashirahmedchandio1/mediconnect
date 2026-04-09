import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { checkAuthRateLimit } from "@/lib/rate-limit";

const PUBLIC_ROUTES = ["/", "/sign-in", "/sign-up", "/api/health"];

function isPublic(pathname: string) {
  return PUBLIC_ROUTES.some(
    (r) => pathname === r || pathname.startsWith(r + "/")
  );
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Rate-limit sensitive auth endpoints (sign-in, sign-up, forgot-password)
  if (
    pathname.startsWith("/api/auth/sign-in") ||
    pathname.startsWith("/api/auth/sign-up") ||
    pathname.startsWith("/api/auth/forgot-password")
  ) {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
      request.headers.get("x-real-ip") ??
      "unknown";
    const { success } = await checkAuthRateLimit(`auth:${ip}`);
    if (!success) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 }
      );
    }
  }

  // Always allow the better-auth API handler
  if (pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  // Fast path: public route with no session cookie — skip the auth DB lookup entirely
  const hasSessionCookie =
    request.cookies.has("better-auth.session_token") ||
    request.cookies.has("__Secure-better-auth.session_token");
  if (!hasSessionCookie && isPublic(pathname)) {
    return NextResponse.next();
  }

  // Get session — uses cookie cache to avoid a DB round-trip on every request
  const session = await auth.api.getSession({
    headers: request.headers,
  });

  // ── Unauthenticated ────────────────────────────────────────────────────────
  if (!session) {
    if (!isPublic(pathname)) {
      const signIn = new URL("/sign-in", request.url);
      signIn.searchParams.set("callbackUrl", request.url);
      return NextResponse.redirect(signIn);
    }
    return NextResponse.next();
  }

  // ── Banned user ─────────────────────────────────────────────────────────────
  if ((session.user as { banned?: boolean }).banned && !pathname.startsWith("/api/auth/sign-out")) {
    const signIn = new URL("/sign-in", request.url);
    signIn.searchParams.set("error", "suspended");
    return NextResponse.redirect(signIn);
  }

  const { role, userType } = session.user as {
    role?: string;
    userType?: string | null;
  };
  const isAdmin = role === "admin";

  // ── Onboarding guard ───────────────────────────────────────────────────────
  // Authenticated users without a userType need to pick a role first
  if (
    !userType &&
    !isAdmin &&
    pathname !== "/onboarding" &&
    !isPublic(pathname)
  ) {
    return NextResponse.redirect(new URL("/onboarding", request.url));
  }

  // ── Role-based route protection ────────────────────────────────────────────
  if (pathname.startsWith("/dashboard/admin") && !isAdmin) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (
    pathname.startsWith("/dashboard/doctor") &&
    userType !== "doctor" &&
    !isAdmin
  ) {
    return NextResponse.redirect(new URL("/dashboard/patient", request.url));
  }

  if (
    pathname.startsWith("/dashboard/patient") &&
    userType !== "patient" &&
    !isAdmin
  ) {
    return NextResponse.redirect(new URL("/dashboard/doctor", request.url));
  }

  // Forward pathname to server components via request header
  const response = NextResponse.next({
    request: {
      headers: new Headers({
        ...Object.fromEntries(request.headers.entries()),
        "x-pathname": pathname,
      }),
    },
  });
  return response;
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
