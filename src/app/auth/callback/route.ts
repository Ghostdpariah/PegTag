import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);

  // 1. Check for Explicit Errors from Supabase (e.g., Expired Link)
  const error = searchParams.get("error");
  const error_description = searchParams.get("error_description");
  const error_code = searchParams.get("error_code");

  if (error) {
    // Forward the error details to our custom UI
    return NextResponse.redirect(
      `${origin}/auth/auth-code-error?error=${error}&error_description=${error_description}&error_code=${error_code}`,
    );
  }

  const code = searchParams.get("code");
  const nextParam = searchParams.get("next");

  // 2. Default Destination: Dashboard
  const next =
    nextParam && nextParam.startsWith("/") && !nextParam.startsWith("//")
      ? nextParam
      : "/dashboard";

  if (code) {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          },
        },
      },
    );

    const { error: sessionError } =
      await supabase.auth.exchangeCodeForSession(code);

    if (!sessionError) {
      revalidatePath("/", "layout");
      return NextResponse.redirect(`${origin}${next}`);
    } else {
      // Handle session exchange failure
      return NextResponse.redirect(
        `${origin}/auth/auth-code-error?error=exchange_failed&error_description=${encodeURIComponent(sessionError.message)}`,
      );
    }
  }

  // 3. Fallback for weird states (No code, no error param)
  return NextResponse.redirect(`${origin}/auth/auth-code-error?error=unknown`);
}

// ❌ CRITICAL: DO NOT ADD 'export const config = { matcher: ... }' HERE.
// That code belongs ONLY in middleware.ts
