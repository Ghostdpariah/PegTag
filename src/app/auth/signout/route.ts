import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

export async function POST(request: Request) {
  const { origin } = new URL(request.url);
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

  // 1. PERFORMANCE: Don't check session. Just destroy it.
  // We wrap in try/catch because we NEVER want a failed network call
  // to prevent the user from being redirected.
  try {
    await supabase.auth.signOut();
  } catch (error) {
    // Log it for us, but don't show the user.
    console.error("LOGOUT_ERROR", error);
  }

  // 2. CLEANUP: Clear cache to force UI update from "Merchant" -> "Guest"
  revalidatePath("/", "layout");

  // 3. UX: Always redirect home, even if the API failed.
  // The user wanted to leave; let them leave.
  return NextResponse.redirect(origin, { status: 302 });
}
