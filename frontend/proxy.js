import { NextResponse } from "next/server";

// Routes that require authentication (matches tutorial pattern)
const protectedRoutes = [
  /^\/recipe(\/.*)?$/,
  /^\/recipes(\/.*)?$/,
  /^\/pantry(\/.*)?$/,
  /^\/dashboard(\/.*)?$/,
  /^\/profile(\/.*)?$/,
];

const isProtectedRoute = (pathname) => {
  return protectedRoutes.some((pattern) => pattern.test(pathname));
};

export default function proxy(request) {
  const { pathname } = request.nextUrl;

  // Check for auth session cookie (set when user logs in)
  const sessionToken = request.cookies.get("servio_session")?.value;

  // 1. Unauthenticated user trying to access a protected route
  if (!sessionToken && isProtectedRoute(pathname)) {
    const signInUrl = new URL("/sign-in", request.url);
    signInUrl.searchParams.set("redirect_url", pathname);
    return NextResponse.redirect(signInUrl);
  }

  // 2. Already logged in user trying to access sign-in or sign-up
  if (sessionToken && (pathname.startsWith("/sign-in") || pathname.startsWith("/sign-up"))) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export { proxy };

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
