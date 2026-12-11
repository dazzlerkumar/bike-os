import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const providerError =
    searchParams.get("error_description") || searchParams.get("error");
  const next = searchParams.get("next") ?? "/account";
  const safeNext = next.startsWith("/") ? next : "/account";

  const forwardedHost = request.headers.get("x-forwarded-host");
  const isLocal = origin.includes("localhost") || origin.includes("127.0.0.1");
  const baseOrigin =
    !isLocal && forwardedHost ? `https://${forwardedHost}` : origin;

  if (providerError) {
    return NextResponse.redirect(
      `${baseOrigin}/account?auth=error&reason=${encodeURIComponent(providerError)}`,
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(
      `${baseOrigin}/account?auth=error&reason=unconfigured`,
    );
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const separator = safeNext.includes("?") ? "&" : "?";
      return NextResponse.redirect(
        `${baseOrigin}${safeNext}${separator}auth=connected`,
      );
    }
    return NextResponse.redirect(
      `${baseOrigin}/account?auth=error&reason=${encodeURIComponent(error.message)}`,
    );
  }

  return NextResponse.redirect(
    `${baseOrigin}/account?auth=error&reason=missing_code`,
  );
}
