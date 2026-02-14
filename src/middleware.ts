import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  // Block /dev/* in production (dev preview routes)
  if (process.env.NODE_ENV === "production" && request.nextUrl.pathname.startsWith("/dev")) {
    return new NextResponse(null, { status: 404 });
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  // Content-Security-Policy: mitigate XSS and injection
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https: blob:",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.paystack.com https://*.paystack.com",
    "font-src 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "base-uri 'self'",
  ].join("; ");
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // ✅ 1. PROTECT THE NEW DASHBOARD
  // We removed "/history" from this list.
  const protectedPaths = ["/dashboard", "/create"];
  const isProtectedTarget = protectedPaths.some((path) =>
    request.nextUrl.pathname.startsWith(path),
  );

  // If trying to access Dashboard/Tool without login -> Send to Auth
  if (isProtectedTarget && !user) {
    const redirectUrl = new URL("/auth", request.url);
    redirectUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(redirectUrl);
  }

  // ✅ 2. HANDLE LOGGED-IN USERS
  // If user is logged in and visits Login Page -> Send to Dashboard
  if (
    user &&
    request.nextUrl.pathname.startsWith("/auth") &&
    !request.nextUrl.pathname.startsWith("/auth/signout")
  ) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // ✅ 3. LEGACY REDIRECT (The Safety Net)
  // If anyone tries to go to /history (like your old email link), force them to /dashboard
  if (request.nextUrl.pathname.startsWith("/history")) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
