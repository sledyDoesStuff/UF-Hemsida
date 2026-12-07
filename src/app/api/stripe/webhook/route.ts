import { NextResponse } from "next/server";
import type Stripe from "stripe";

import { isUuid } from "@/lib/api";
import { billingKindOf, completeBillingSession, recordPlusInvoice, syncSubscription } from "@/lib/billing";
import { data } from "@/lib/data";
import { getStripe } from "@/lib/stripe";

/**
 * POST /api/stripe/webhook
 *
 * Platform events ("Events on your account") – what UF companies pay UF-Torget:
 *   checkout.session.completed / async_payment_succeeded → registration fee paid / Plus started
 *   customer.subscription.created / updated / deleted    → Plus on or off
 *   invoice.paid                                          → Plus receipt
 * Connect events ("Events on connected accounts") – buyers paying UF companies
 * (direct charges, so the Checkout Sessions live on the connected accounts):
 *   checkout.session.completed / async_payment_succeeded → order paid
 *   checkout.session.expired / async_payment_failed      → cancel + restore stock
 *   account.updated → "Ej kopplad" / "Under granskning" / "Aktiv"
 *
 * Use STRIPE_WEBHOOK_SECRET for the platform endpoint and
 * STRIPE_CONNECT_WEBHOOK_SECRET for the Connect endpoint.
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

  // Set on "Events on connected accounts". The UF companies own those accounts (full
  // Dashboard), so anything they could create themselves must be checked against our records.
  const connectedAccount = event.account ?? null;

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object;
        if (billingKindOf(session)) {
          // Registration fee / Plus are only ever paid to the platform account.
          if (!connectedAccount) await completeBillingSession(session);
          break;
        }
        const orderId = await orderForSession(session, connectedAccount);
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
        if (billingKindOf(session)) break; // nothing was reserved for an unpaid fee
        const orderId = await orderForSession(session, connectedAccount);
        if (orderId) await data.cancelUnpaidStripeOrder(orderId);
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        if (!connectedAccount) await syncSubscription(event.data.object);
        break;
      case "invoice.paid":
        if (!connectedAccount) await recordPlusInvoice(event.data.object);
        break;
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

/**
 * The order a buyer's Checkout Session belongs to – only if it is the session
 * our checkout created for that order (attachCheckoutSession) and, for Connect
 * events, it lives on that order's UF company account. A session someone made
 * by hand with copied metadata is ignored.
 */
async function orderForSession(session: Stripe.Checkout.Session, connectedAccount: string | null): Promise<string | null> {
  const orderId = session.metadata?.order_id ?? session.client_reference_id;
  if (!isUuid(orderId)) return null;
  const info = await data.getOrderPaymentInfo(orderId);
  if (!info || info.paymentMethod !== "stripe" || info.stripeCheckoutSessionId !== session.id) return null;
  if (connectedAccount && connectedAccount !== info.stripeAccountId) return null;
  return orderId;
}
