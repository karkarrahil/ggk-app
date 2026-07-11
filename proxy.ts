import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function proxy(req) {
    const { token } = req.nextauth;
    const { pathname } = req.nextUrl;

    // API routes do their own auth/validation; never redirect them through the
    // onboarding gate (that would block the very call that saves the profile).
    if (pathname.startsWith("/api")) {
      return NextResponse.next();
    }

    // Signed-in users who haven't finished onboarding (Phase 3) are funneled
    // there before they can reach the rest of the app.
    if (
      token &&
      !token.profileComplete &&
      pathname !== "/onboarding"
    ) {
      return NextResponse.redirect(new URL("/onboarding", req.url));
    }

    // Don't let a fully-onboarded user sit on the onboarding page.
    if (token && token.profileComplete && pathname === "/onboarding") {
      return NextResponse.redirect(new URL("/dashboard", req.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => Boolean(token),
    },
    pages: { signIn: "/login" },
  }
);

// Protect everything except auth pages, NextAuth API, and static assets.
export const config = {
  matcher: [
    "/((?!login|register|forgot-password|reset-password|verify-email|api/auth|_next/static|_next/image|favicon.ico).*)",
  ],
};
