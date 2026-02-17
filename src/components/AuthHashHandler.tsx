"use client";

import { Suspense, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase";

/**
 * Handles Supabase magic link implicit flow.
 * Supabase may redirect to Site URL (homepage) or our callback with tokens in the hash (#access_token=...).
 * Hash is never sent to the server, so we must handle it client-side and redirect to dashboard.
 */
function AuthHashHandlerInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirected = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const hash = window.location.hash;
    if (!hash) return;

    // Supabase implicit flow puts tokens in the hash
    const hasAuthParams =
      hash.includes("access_token=") || hash.includes("refresh_token=");
    if (!hasAuthParams) return;

    const next =
      searchParams?.get("next") ??
      new URLSearchParams(window.location.search).get("next");
    const destination =
      next && next.startsWith("/") && !next.startsWith("//")
        ? next
        : "/dashboard";

    const supabase = createClient();
    const doRedirect = () => {
      if (redirected.current) return;
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (redirected.current) return;
        if (session) {
          redirected.current = true;
          if (window.history.replaceState) {
            window.history.replaceState(
              null,
              "",
              window.location.pathname + (window.location.search || "")
            );
          }
          router.replace(destination);
        }
      });
    };
    doRedirect();
    const t = setTimeout(doRedirect, 500);
    return () => clearTimeout(t);
  }, [router, searchParams]);

  return null;
}

export function AuthHashHandler() {
  return (
    <Suspense fallback={null}>
      <AuthHashHandlerInner />
    </Suspense>
  );
}
