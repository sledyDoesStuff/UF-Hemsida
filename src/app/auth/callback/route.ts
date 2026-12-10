import { NextResponse, type NextRequest } from "next/server";

import { confirmedLandingPath } from "@/lib/account";
import { isSupabaseConfigured } from "@/lib/env";
import { safeNextPath } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

/** GET /auth/callback?code=…&next=… – e-mail confirmation and password reset links from Supabase Auth. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const code = searchParams.get("code");

  if (code && isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(confirmedLandingPath(next, data.user), origin));
  }
  const failed = next.startsWith("/nytt-losenord") ? "/glomt-losenord?fel=lank" : "/logga-in?fel=lank";
  return NextResponse.redirect(new URL(failed, origin));
}
