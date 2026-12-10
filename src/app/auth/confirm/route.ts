import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { confirmedLandingPath } from "@/lib/account";
import { isSupabaseConfigured } from "@/lib/env";
import { safeNextPath } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

const TYPES: EmailOtpType[] = ["signup", "recovery", "email", "email_change", "invite", "magiclink"];

/**
 * GET /auth/confirm?token_hash=…&type=…&next=… – links from Supabase Auth e-mails when the
 * templates use {{ .TokenHash }} (see LANSERING.md). Unlike /auth/callback (?code=), this works
 * when the link is opened on another device or browser than the one that asked for it.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const fallback = type === "recovery" ? "/nytt-losenord" : "/dashboard/skapa";
  const next = safeNextPath(searchParams.get("next"), fallback);

  if (tokenHash && type && TYPES.includes(type) && isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(confirmedLandingPath(next, data.user), origin));
  }
  return NextResponse.redirect(new URL(type === "recovery" ? "/glomt-losenord?fel=lank" : "/logga-in?fel=lank", origin));
}
