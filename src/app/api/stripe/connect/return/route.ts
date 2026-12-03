import { NextResponse } from "next/server";

import { requestOrigin } from "@/lib/api";
import { siteUrl } from "@/lib/env";
import { syncStripeAccountStatus } from "@/lib/stripe-connect";

/** GET – Stripe's return_url after onboarding. Syncs the account status, then back to "Betalningar". */
export async function GET(request: Request) {
  const origin = siteUrl(requestOrigin(request));
  try {
    await syncStripeAccountStatus();
    return NextResponse.redirect(new URL("/dashboard/betalningar?stripe=klart", origin), 303);
  } catch (error) {
    console.error("[stripe] status sync failed", error);
    return NextResponse.redirect(new URL("/dashboard/betalningar?stripe=fel", origin), 303);
  }
}
