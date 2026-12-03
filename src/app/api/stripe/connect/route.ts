import { NextResponse } from "next/server";

import { json, jsonError, requestOrigin } from "@/lib/api";
import { siteUrl } from "@/lib/env";
import { startStripeOnboarding } from "@/lib/stripe-connect";

/** POST /api/stripe/connect – "Koppla Stripe-konto" → { url } to Stripe's hosted onboarding. */
export async function POST(request: Request) {
  try {
    const url = await startStripeOnboarding(siteUrl(requestOrigin(request)));
    return json({ url });
  } catch (error) {
    return jsonError(error, "Kunde inte starta kopplingen till Stripe. Försök igen.");
  }
}

/** GET – Stripe's refresh_url: an onboarding link expired, so create a new one and redirect. */
export async function GET(request: Request) {
  const origin = siteUrl(requestOrigin(request));
  try {
    const url = await startStripeOnboarding(origin);
    return NextResponse.redirect(new URL(url, origin), 303);
  } catch (error) {
    console.error("[stripe] onboarding refresh failed", error);
    return NextResponse.redirect(new URL("/dashboard/betalningar?stripe=fel", origin), 303);
  }
}
