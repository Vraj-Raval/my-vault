import { type NextRequest, NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const code = request.nextUrl.searchParams.get("code");
  if (!tokenHash && !code) {
    return NextResponse.redirect(new URL("/auth/v1/login?confirmation=invalid", request.url));
  }

  const supabase = await createClient();
  const { error } = tokenHash
    ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "email" })
    : await supabase.auth.exchangeCodeForSession(code!);
  const destination = error ? "/auth/v1/login?confirmation=invalid" : "/dashboard/default";

  // Do not carry the one-time token into the destination URL.
  return NextResponse.redirect(new URL(destination, request.url));
}
