import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);

  // 1. Check for Explicit Errors
  const error = searchParams.get("error");
  const error_description = searchParams.get("error_description");
  const error_code = searchParams.get("error_code");

  if (error) {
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

  // When no code: Supabase may use implicit flow (tokens in hash). Hash is never sent to server.
  // Serve the app so client-side AuthHashHandler can detect hash and redirect to dashboard.
  if (!code) {
    return NextResponse.rewrite(new URL("/", request.url));
  }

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
            try {
              cookiesToSet.forEach(({ name, value, options }) =>
                cookieStore.set(name, value, options),
              );
            } catch {
              // Ignored
            }
          },
        },
      },
    );

    const { error: sessionError } =
      await supabase.auth.exchangeCodeForSession(code);

    if (!sessionError) {
      revalidatePath("/", "layout"); // Clear cache so the UI knows we are logged in
      return NextResponse.redirect(`${origin}${next}`);
    } else {
      return NextResponse.redirect(
        `${origin}/auth/auth-code-error?error=exchange_failed&error_description=${encodeURIComponent(sessionError.message)}`,
      );
    }
  }
}
