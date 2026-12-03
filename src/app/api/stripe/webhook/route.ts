import { NextResponse } from "next/server";
import type Stripe from "stripe";

import { data } from "@/lib/data";
import { getStripe } from "@/lib/stripe";

/**
 * POST /api/stripe/webhook
 *
 * Platform events (destination charges are created on the platform account):
 *   checkout.session.completed / async_payment_succeeded → order paid
 *   checkout.session.expired / async_payment_failed      → cancel + restore stock
 * Connect events ("Events on connected accounts"):
 *   account.updated → "Ej kopplad" / "Under granskning" / "Aktiv"
 *
 * Use STRIPE_WEBHOOK_SECRET for the platform endpoint and, if you create a
 * separate Connect endpoint, STRIPE_CONNECT_WEBHOOK_SECRET for that one.
 */
export async function POST(request: Request) {
  const secrets = [process.env.STRIPE_WEBHOOK_SECRET, process.env.STRIPE_CONNECT_WEBHOOK_SECRET].filter(
    (s): s is string => Boolean(s),
  );
  if (!process.env.STRIPE_SECRET_KEY || secrets.length === 0) {
    return NextResponse.json({ error: "Stripe-webhooken är inte konfigurerad." }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Signatur saknas." }, { status: 400 });
  const payload = await request.text();

  let event: Stripe.Event | null = null;
  for (const secret of secrets) {
    try {
      event = await getStripe().webhooks.constructEventAsync(payload, signature, secret);
      break;
    } catch {
      // Try the next configured secret.
    }
  }
  if (!event) return NextResponse.json({ error: "Ogiltig signatur." }, { status: 400 });

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object;
        const orderId = session.metadata?.order_id ?? session.client_reference_id;
        if (orderId && session.payment_status === "paid") {
          const paymentIntent =
            typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null);
          await data.markStripeOrderPaid(orderId, paymentIntent);
        }
        break;
      }
      case "checkout.session.expired":
      case "checkout.session.async_payment_failed": {
        const session = event.data.object;
        const orderId = session.metadata?.order_id ?? session.client_reference_id;
        if (orderId) await data.cancelUnpaidStripeOrder(orderId);
        break;
      }
      case "account.updated": {
        const account = event.data.object;
        await data.updateStripeAccountStatus(account.id, {
          chargesEnabled: account.charges_enabled ?? false,
          detailsSubmitted: account.details_submitted ?? false,
          payoutsEnabled: account.payouts_enabled ?? false,
        });
        break;
      }
      default:
        break;
    }
  } catch (error) {
    console.error(`[stripe] webhook ${event.type} failed`, error);
    // 500 → Stripe retries the event later.
    return NextResponse.json({ error: "Kunde inte hantera händelsen." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
