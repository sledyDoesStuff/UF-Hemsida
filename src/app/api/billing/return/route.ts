import { NextResponse } from "next/server";

import { requestOrigin } from "@/lib/api";
import { billingKindOf, completeBillingSession } from "@/lib/billing";
import { getOwnCompany } from "@/lib/data";
import { siteUrl } from "@/lib/env";
import { getStripe, isStripeSimulated } from "@/lib/stripe";

/**
 * GET /api/billing/return?session_id=… – Stripe Checkout's success_url for the
 * registration fee and Plus. Confirms the payment right away (the webhook does
 * the same, idempotently) so the shop is published / Plus is on when the owner
 * lands back in the dashboard.
 */
export async function GET(request: Request) {
  const origin = siteUrl(requestOrigin(request));
  const to = (path: string) => NextResponse.redirect(new URL(path, origin), 303);
  const sessionId = new URL(request.url).searchParams.get("session_id");
  if (!sessionId || isStripeSimulated()) return to("/dashboard/abonnemang");

  try {
    const company = await getOwnCompany();
    if (!company) return to("/logga-in?next=/dashboard/abonnemang");
    const session = await getStripe().checkout.sessions.retrieve(sessionId);
    if (session.metadata?.company_id !== company.id || !billingKindOf(session)) return to("/dashboard/abonnemang");

    const done = await completeBillingSession(session);
    if (!done) return to("/dashboard/abonnemang?betalning=behandlas");
    return to(done.kind === "listing_fee" ? "/dashboard/betalningar?publicerad=1" : "/dashboard/abonnemang?plus=aktiv");
  } catch (error) {
    console.error("[billing] return failed", error);
    return to("/dashboard/abonnemang?betalning=fel");
  }
}
